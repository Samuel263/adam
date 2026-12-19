export type MenuItem = {
  id: string
  icon: string
  k: string
}

export const MENU: (MenuItem | 'sep')[] = [
 {
  "id": "files",
  "icon": "<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48\"/></svg>",
  "k": ""
 },
 {
  "id": "cloud",
  "icon": "<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20.4 18.4A5 5 0 0 0 18 9h-1.3A8 8 0 1 0 3 16.3M16 16l-4-4-4 4M12 12v9\"/></svg>",
  "k": ""
 },
 {
  "id": "plugin",
  "icon": "<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8.5 15.5L4 20M7 11l6 6M10.5 7.5l6 6M15 3l-2.5 2.5M21 9l-2.5 2.5M9 9l6 6-3 3a4.2 4.2 0 0 1-6-6z\"/></svg>",
  "k": "c"
 },
 {
  "id": "project",
  "icon": "<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M21 18.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5v-12A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9z\"/></svg>",
  "k": "c"
 },
 "sep",
 {
  "id": "research",
  "icon": "<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3.5 12.5l11-5.5 2 4.5-11 5.5zM16.5 9.5l3.5-1.5M10 15.5L8 21M11 15l3.5 6M7 6.5l1.2-1.3\"/></svg>",
  "k": "p"
 },
 {
  "id": "council",
  "icon": "<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 6l4 4M9 11l4 4M7.5 12.5l5-5 5 5-5 5zM11 16l-7.5 5.5M4 21h8\"/></svg>",
  "k": ""
 },
 {
  "id": "resumes",
  "icon": "<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M12 3v3M12 18v3M3 12h3M18 12h3\"/></svg>",
  "k": "c"
 },
 {
  "id": "labs",
  "icon": "<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3\"/></svg>",
  "k": "c"
 },
 {
  "id": "connectors",
  "icon": "<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9 7H7a4 4 0 0 0 0 8h2M15 7h2a4 4 0 0 1 0 8h-2M8 11h8\"/></svg>",
  "k": "c"
 }
]
