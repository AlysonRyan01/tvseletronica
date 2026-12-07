import { useRef, type RefObject } from 'react';
import { Icon } from './icons';

interface Props {
  inputId: string;
  listId: string;
  inputRef: RefObject<HTMLInputElement | null>;
  icon: string;
  title: string;
  hint: string;
  accept: string;
  names: string[];
  onNames: (names: string[]) => void;
}

export function UploadZone({ inputId, listId, inputRef, icon, title, hint, accept, names, onNames }: Props) {
  const clicking = useRef(false);

  function openPicker() {
    if (clicking.current) return;
    clicking.current = true;
    inputRef.current?.click();
    clicking.current = false;
  }

  return (
    <div className="upload-zone" onClick={openPicker}>
      <button type="button" className="upload-trigger">
        <Icon d={icon} />
        <span>
          <span className="upload-trigger-text">{title} <span className="required-mark">*</span></span>
          <span className="upload-trigger-sub">{hint}</span>
        </span>
      </button>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        style={{ display: 'none' }}
        multiple
        accept={accept}
        onChange={(e) => onNames(Array.from(e.currentTarget.files ?? [], (f) => f.name))}
      />
      <div id={listId} className="upload-list">
        {names.map((name, i) => <div key={i} className="upload-file">{name}</div>)}
      </div>
    </div>
  );
}
