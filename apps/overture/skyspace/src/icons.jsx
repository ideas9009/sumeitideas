import React from 'react';

const icons = {
  window: <path d="M10 5H4v15h15v-7M13 4h7v7m0-7-9 9"/>,
  fonts: <path d="M3 19 9 5l6 14M5.5 14h7M20 12a3 3 0 1 0 0 6h1v-6z"/>,
  logo: <><path d="M12 2.5 21.5 8 12 13.5 2.5 8 12 2.5Z"/><path d="m2.5 12 9.5 5.5 9.5-5.5M2.5 16l9.5 5.5 9.5-5.5"/></>,
  home: <><path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-6h6v6"/></>,
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>,
  write: <><path d="M6 3h8l4 4v14H6zM14 3v5h4"/><path d="M9 12h6m-6 4h6"/></>,
  grid: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11m6-11v11M3 14h18"/></>,
  deck: <><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v4m-4 0h8m-6-13 5 2.5-5 2.5z"/></>,
  search: <><circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  chevron: <path d="m9 18 6-6-6-6"/>,
  down: <path d="m6 9 6 6 6-6"/>,
  slash: <path d="m5 19 14-14"/>,
  back: <path d="m14 18-6-6 6-6"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  download: <><path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/></>,
  menu: <path d="M4 6h16M4 12h16M4 18h16"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  pause: <path d="M9 5v14m6-14v14"/>,
  play: <path d="m8 5 12 7-12 7z"/>,
  external: <path d="M7 17 17 7M8 7h9v9"/>,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5"/>,
  minus: <path d="M5 12h14"/>,
  tools: <><circle cx="10" cy="10" r="5"/><path d="m14 14 5 5M8 10h4m-2-2v4"/></>,
  insert: <><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 12h8m-4-4v8"/></>,
  sheet_setup: <><path d="M15 4H4v16h16v-8M4 9h8M9 9v11M4 14h8"/><circle cx="17" cy="8" r="3"/><path d="M17 4v1m0 6v1m-4-4h1m6 0h1"/></>,
  rotate: <path d="M18 8a7 7 0 1 0 1 7M18 4v4h-4"/>,
  horizontal_arrows: <path d="M4 12h16m-12-4-4 4 4 4m8-8 4 4-4 4"/>,
  chevron_right: <path d="m9 18 6-6-6-6"/>,
  chevron_left: <path d="m15 18-6-6 6-6"/>,
  spinner: <path d="M19 12a7 7 0 1 1-7-7"/>,
};
const writerPaths = {
  volume_up: 'M3 9v6h4l5 4V5L7 9zm12 0a4 4 0 0 1 0 6m2-9a7 7 0 0 1 0 12',
  play_arrow: 'M8 4l13 8-13 8z',
  pause: 'M9 5v14m6-14v14',
  stop: 'M6 6h12v12H6z',
  add: 'M12 5v14M5 12h14',
  arrow_forward: 'm12 5 7 7-7 7M5 12h14',
  bookmark_add: 'M5 4h9v16l-4.5-3L5 20zM19 5v6m-3-3h6',
  close: 'm6 6 12 12M6 18 18 6',
  closed_caption: 'M3 5h18v14H3zM10 10a2 2 0 1 0 0 4m7-4a2 2 0 1 0 0 4',
  delete: 'M4 6h16M9 6V3h6v3m3 0-1 15H7L6 6m4 4v7m4-7v7',
  draft: 'M6 3h8l4 4v14H6zM14 3v5h4',
  edit_note: 'M3 6h14M3 11h11M3 16h8m3 3 1-4 5-5 2 2-5 5z',
  movie: 'M3 9h18v11H3zM3 9V5l17-2 1 4-18 2m4-5 3 4m4-5 3 4',
  note_add: 'M6 3h8l4 4v14H6zM14 3v5h4m-6 3v6m-3-3h6',
  record_voice_over: 'M11 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM2 20v-2c0-4 12-4 12 0v2zm14-15c3 3 3 7 0 10m3-13c5 5 5 11 0 16',
  schedule: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM12 6v6l4 2',
  title: 'M4 5h16M12 5v14M8 19h8',
  tune: 'M3 6h7m4 0h7M3 12h12m4 0h2M3 18h3m4 0h11M10 4v4m5 2v4M6 16v4',
  upload_file: 'M6 3h8l4 4v14H6zM14 3v5h4m-6 9v-6m-3 3 3-3 3 3',
  article: 'M6 3h9l3 3v15H6zM14 3v5h4M9 12h6m-6 4h6',
  arrow_back: 'm12 5-7 7 7 7M5 12h14',
  check_circle: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM7.5 12l3 3 6-6',
  chevron_down: 'm7 10 5 5 5-5',
  download: 'M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4',
  error: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM12 7v6m0 3h.01',
  format_align_center: 'M3 5h18M6 10h12M3 15h18M6 20h12',
  format_align_justify: 'M3 5h18M3 10h18M3 15h18M3 20h18',
  format_align_left: 'M3 5h18M3 10h12M3 15h18M3 20h12',
  format_align_right: 'M3 5h18M9 10h12M3 15h18M9 20h12',
  format_bold: 'M6 4h7a4 4 0 0 1 0 8H6zm0 8h8a4 4 0 0 1 0 8H6z',
  format_clear: 'M7 4h13m-6 0-2 6m-2 4-2 6M3 3l18 18',
  format_color_text: 'M6 17 12 4l6 13M8 13h8M4 21h16',
  format_italic: 'M10 4h10M4 20h10m1-16L9 20',
  format_indent_decrease: 'M3 5h18M10 10h11M10 15h11M3 20h18m3-6-3-2 3-2',
  format_indent_increase: 'M3 5h18M10 10h11M10 15h11M3 20h18m0 0M3 10l3 2-3 2',
  format_list_bulleted: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  format_list_numbered: 'M9 6h11M9 12h11M9 18h11M4 3l1-1v6M4 8h3M3 12c0-3 5-3 4 0-1 2-4 1-4 5h4',
  format_underlined: 'M6 4v7a6 6 0 0 0 12 0V4M4 21h16',
  horizontal_rule: 'M3 12h18',
  image: 'M3 4h18v16H3zM3 17l5-5 4 4 4-5 5 6M9 8h.01',
  ink_highlighter: 'm4 15 10-10 5 5L9 20H4zm10-10 2-2 5 5-2 2M3 22h18',
  insert_page_break: 'M5 3h14v6M5 3v6m0 6v6h14v-6M3 12h3m3 0h2m2 0h2m3 0h3',
  left_panel_open: 'M3 5h18v14H3zM9 5v14m4-10h4m-4 5h4',
  link: 'M10 7H8a5 5 0 0 0 0 10h2m4-10h2a5 5 0 0 1 0 10h-2M8 12h8',
  print: 'M6 8V3h12v5M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11h1',
  redo: 'm14 4 6 6-6 6m6-6H9a5 5 0 0 0 0 10',
  search: 'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0zm-1.5 4.5 5 5',
  shape_line: 'M3 4h8v8H3zM21 16a5 5 0 1 1-10 0 5 5 0 0 1 10 0z',
  strikethrough_s: 'M17 6c-2-4-10-4-10 1 0 2 2 3 5 4m3 3c4 1 2 7-3 7-3 0-5-1-6-3M3 12h18',
  subscript: 'm4 6 8 10m0-10L4 16m11-2c0-3 5-3 5 0 0 2-5 4-5 6h5',
  superscript: 'm4 8 8 10m0-10L4 18m11-12c0-3 5-3 5 0 0 2-5 4-5 6h5',
  table_chart: 'M3 4h18v16H3zm0 5h18M9 9v11m6-11v11M3 14h18',
  text_fields: 'M3 5h12M9 5v14m5-10h7m-3.5 0v10',
  undo: 'm10 4-6 6 6 6m-6-6h11a5 5 0 0 1 0 10',
  vertical_align_top: 'M4 4h16m-8 4v12m-4-8 4-4 4 4',
  vertical_align_center: 'M4 12h16m-8-8v5m-3-3 3 3 3-3m-3 14v-5m-3 3 3-3 3 3',
  vertical_align_bottom: 'M4 20h16m-8-4V4m-4 8 4 4 4-4',
  zoom_in: 'M15 10a5 5 0 1 1-10 0 5 5 0 0 1 10 0zm-1 4 5 5M8 10h4m-2-2v4',
  zoom_out: 'M15 10a5 5 0 1 1-10 0 5 5 0 0 1 10 0zm-1 4 5 5M8 10h4',
};

function Svg({shape,size}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{shape}</svg>;
}

export function Icon({name,size=20}) {
  const key=name.replaceAll('-','_');
  return <Svg size={size} shape={icons[key]??(writerPaths[key]?<path d={writerPaths[key]}/>:null)}/>;
}

export function WriteSymbol({name}) {
  const path=writerPaths[name];
  return <span className="write-symbol" aria-hidden="true">
    <Svg size={19} shape={path?<path d={path}/>:icons[name]}/>
  </span>;
}
