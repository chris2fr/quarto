-- HTML: `decisions` and `actions` get a real heading (same level as the
-- body's top-level sections, `#`) instead of the boxed ::before label, so
-- they show up in the outline / table of contents like any other section.
local heading_for_class = {
  decisions = 'Décisions',
  actions   = 'Actions',
}

function Div(el)
  for class, heading in pairs(heading_for_class) do
    if el.classes:includes(class) then
      table.insert(el.content, 1, pandoc.Header(1, pandoc.Str(heading)))
      return el
    end
  end
end
