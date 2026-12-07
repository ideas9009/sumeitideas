import React from 'react';
import {FontPicker} from './FontPicker.jsx';
import {ColorSwatch,FieldLabel,IconButton} from './SkyspaceUI.jsx';
import {systemFontNames} from './scriptFonts.js';
import {fontFamilyStyle} from './fontLibrary.js';

export const fonts = systemFontNames;
export const sizes = [10, 12, 14, 16, 18, 24, 32, 40, 48, 60, 72];
export const alignments = [['left','Left'], ['center','Center'], ['right','Right'], ['justify','Justify']];

export function Formatting({value, onChange, disabled = false, allowedSizes = sizes, preserveSelection = false, showAlignment = true, compactFontRow = false}) {
  return <fieldset className={'formatting'+(compactFontRow?' grid-formatting':'')} disabled={disabled} aria-label="Text formatting">
    <div className={compactFontRow?'grid-font-row':undefined}>
      <div className="format-font">{compactFontRow&&<FieldLabel>Font</FieldLabel>}
        <FontPicker value={value.font??(compactFontRow?'Segoe UI':undefined)} disabled={disabled} onChange={font => onChange({font})}/>
      </div>
      <label>Size<select aria-label="Font size" value={value.size ?? (showAlignment ? '' : 16)} onChange={event => onChange({size:Number(event.target.value)})}>
        <option value="" disabled>Size</option>
        {allowedSizes.map(size => <option key={size} value={size}>{size} px</option>)}
      </select></label>
    </div>
    <div className="format-color-row"><FieldLabel>Text color</FieldLabel><ColorSwatch label="Text color"
      value={value.color||'#192640'} onChange={color=>onChange({color})}/></div>
    <div className="format-buttons" aria-label="Text style">
      {Object.entries({bold:'format_bold',italic:'format_italic',underline:'format_underlined'}).map(([style,icon])=>
        <IconButton compact key={style} command={style} icon={icon} aria-pressed={Boolean(value[style])}
          onMouseDown={preserveSelection?event=>event.preventDefault():undefined} onClick={()=>onChange({[style]:!value[style]})}/>)}
    </div>
    {showAlignment && <label>Align<select aria-label="Text alignment" value={value.align ?? ''} onChange={event => onChange({align:event.target.value})}>
      <option value="" disabled>Align</option>
      {alignments.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
    </select></label>}
  </fieldset>;
}

export function textStyle(format = {}) {
  return {
    ...(format.font ? fontFamilyStyle(format.font) : {}),
    fontSize: format.size && `${format.size}px`,
    color: format.color,
    fontWeight: format.bold ? '700' : undefined,
    fontStyle: format.italic ? 'italic' : undefined,
    textDecoration: format.underline ? 'underline' : undefined,
    textAlign: format.align,
    letterSpacing:Number.isFinite(format.letterSpacing)?format.letterSpacing+'px':undefined,
    lineHeight:format.lineHeight,
  };
}

