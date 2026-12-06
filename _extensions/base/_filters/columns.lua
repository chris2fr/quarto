-- ::: {.columns} with ::: {.column width="60%"} children, rendered side by
-- side in every format. Quarto's own handling of `.columns` doesn't apply
-- with this extension's custom templates (no theme, no bootstrap grid), so
-- the columns were silently stacked. Runs at the default (pre-quarto)
-- position so it consumes the divs before Quarto sees them.
--
--   latex  one RawBlock holding minipages joined by \hfill (block-level
--          separators would put a paragraph break between the minipages
--          and stack them, so the columns are written to LaTeX here).
--   typst  #grid(columns: (60%, 40%), ...)
--   html   flex row; each column gets flex-basis from its width.
--   plain  columns flattened to consecutive blocks.
--   other  (markdown, ...) left untouched.
--
-- `width` is "60%" or a fraction ("0.6"); columns without one share what
-- is left equally. Optional `gutter` attribute on `.columns` (CSS/Typst
-- length, default 1.5em; LaTeX uses a fixed 5mm).

local fmt = FORMAT or ''
local is_latex = fmt:match('latex') or fmt:match('pdf')
local is_typst = fmt:match('typst')
local is_html  = fmt:match('html')
local is_plain = fmt == 'plain'

local function width_of(col)
  local w = col.attributes['width']
  if not w then return nil end
  local pct = w:match('^(%d+%.?%d*)%%$')
  if pct then return tonumber(pct) / 100 end
  return tonumber(w)
end

local function columns_of(el)
  local cols = {}
  for _, b in ipairs(el.content) do
    if b.t == 'Div' and b.classes:includes('column') then
      table.insert(cols, b)
    end
  end
  return cols
end

-- Fractions summing to <= 1 (before gutters); unset widths share the rest.
local function fractions(cols)
  local fr, used, unset = {}, 0, 0
  for i, c in ipairs(cols) do
    fr[i] = width_of(c)
    if fr[i] then used = used + fr[i] else unset = unset + 1 end
  end
  if unset > 0 then
    local each = math.max(1 - used, 0.1 * unset) / unset
    for i = 1, #cols do fr[i] = fr[i] or each end
  end
  return fr
end

-- Make images fill their column unless they already carry a size.
local function fit_images(blocks)
  return pandoc.walk_block(pandoc.Div(blocks), {
    Image = function(img)
      if not img.attributes.width and not img.attributes.height then
        img.attributes.width = '100%'
      end
      return img
    end,
  }).content
end

-- LaTeX floats (figure) are illegal inside a minipage ("Not in outer par
-- mode"): unwrap captioned figures to their content + a centered caption.
local function unfloat(blocks)
  return pandoc.walk_block(pandoc.Div(blocks), {
    Figure = function(fig)
      local out = {}
      for _, b in ipairs(fig.content) do table.insert(out, b) end
      if #fig.caption.long > 0 then
        local cap = pandoc.utils.blocks_to_inlines(fig.caption.long)
        local inl = pandoc.Inlines({ pandoc.RawInline('latex', '\\begin{center}\\small ') })
        inl:extend(cap)
        inl:insert(pandoc.RawInline('latex', '\\end{center}'))
        table.insert(out, pandoc.Para(inl))
      end
      return out
    end,
  }).content
end

local function write(blocks, to)
  return (pandoc.write(pandoc.Pandoc(blocks), to):gsub('\n+$', ''))
end

function Div(el)
  if not el.classes:includes('columns') then return nil end
  local cols = columns_of(el)
  if #cols == 0 then return nil end
  local fr = fractions(cols)
  io.stderr:write(string.format('columns.lua: %d columns (FORMAT=%s)\n', #cols, fmt))

  if is_latex then
    local gap = #cols > 1 and 0.03 or 0
    local parts = {}
    for i, c in ipairs(cols) do
      local w = fr[i] * (1 - gap * (#cols - 1))
      table.insert(parts, string.format(
        '\\begin{minipage}[t]{%.4f\\linewidth}\\vspace{0pt}\n%s\n\\end{minipage}',
        w, (write(unfloat(fit_images(c.content)), 'latex')
              :gsub('width=1\\textwidth', 'width=\\linewidth'))))
    end
    local sep = '%\n\\hspace{\\fill}%\n'
    return pandoc.RawBlock('latex',
      '\\par\\noindent\n' .. table.concat(parts, sep) .. '\n\\par\\medskip')

  elseif is_typst then
    local gutter = el.attributes['gutter'] or '1.5em'
    local widths, bodies = {}, {}
    for i, c in ipairs(cols) do
      table.insert(widths, string.format('%.2ffr', fr[i] * 100))
      table.insert(bodies, '[\n' .. write(fit_images(c.content), 'typst') .. '\n]')
    end
    return pandoc.RawBlock('typst', string.format(
      '#grid(columns: (%s), column-gutter: %s, %s)',
      table.concat(widths, ', '), gutter, table.concat(bodies, ', ')))

  elseif is_html then
    local gutter = el.attributes['gutter'] or '1.5em'
    local out = {}
    for i, c in ipairs(cols) do
      local d = pandoc.Div(fit_images(c.content), pandoc.Attr('', c.classes))
      d.attributes['style'] = string.format('flex:%.2f 1 0;min-width:0;', fr[i] * 100)
      table.insert(out, d)
    end
    local row = pandoc.Div(out, pandoc.Attr(el.identifier, { 'columns' }))
    row.attributes['style'] = 'display:flex;flex-wrap:wrap;align-items:flex-start;gap:' .. gutter .. ';'
    return row

  elseif is_plain then
    local out = {}
    for _, c in ipairs(cols) do
      for _, b in ipairs(c.content) do table.insert(out, b) end
    end
    return out
  end
end
