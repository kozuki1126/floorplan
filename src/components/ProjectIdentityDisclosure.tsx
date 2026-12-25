import type { ReactNode } from 'react';
import { Pencil } from 'lucide-react';
import './ProjectIdentityDisclosure.css';

interface ProjectIdentityDisclosureProps {
  open:boolean;
  onToggle?:(open:boolean)=>void;
  name:string;
  storeTypeLabel:string;
  children:ReactNode;
}

/** Native disclosure; session state owned by App so drawer remount is safe. */
export function ProjectIdentityDisclosure({open,onToggle,name,storeTypeLabel,children}:ProjectIdentityDisclosureProps){
  const displayName=name.length===0?'名称未設定':name;
  const fullIdentity=`プラン名・業態：${displayName} ／ ${storeTypeLabel}`;
  return <details className="panel-disclosure project-identity-disclosure" data-role="project-identity-disclosure"
      open={open} onToggle={event=>onToggle?.(event.currentTarget.open)}>
    <summary aria-label={fullIdentity} title={fullIdentity}
      onKeyDown={event=>{if(event.code==='Space'||event.key===' ')event.stopPropagation();}}>
      <span className="project-identity-summary-heading"><Pencil size={13} aria-hidden="true"/><span>プラン情報</span><span className="project-identity-store-type">{storeTypeLabel}</span></span>
      <span className="project-identity-summary-name" data-role="project-identity-name">{displayName}</span>
    </summary>
    <div className="panel-disclosure-content">{children}</div>
  </details>;
}
