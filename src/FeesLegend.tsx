import {useEffect,useRef,useState} from 'react';
import {client} from './client';
import {affiliations,money} from './model';
import {feeFor,parseFee,FEE_KEYS,PTO25_MEMBER_FEE,PTO25_STUDENT_FEE,LEB25_MEMBER_FEE,LEB25_STUDENT_FEE,type FeeMap} from './fees';

const table='registration_fee_schedule';
const errorText=(e:unknown)=>e&&typeof e==='object'&&'message' in e?String(e.message):String(e);
export function useFees(){
  const [fees,setFees]=useState<FeeMap|null>(null);
  const [error,setError]=useState('');
  const serial=useRef(0);
  const active=useRef(false);
  async function reload(){
    const ticket=++serial.current;
    try {
      const {data,error}=await client!.from(table).select('code,amount').order('code');
      if(error)throw error;
      if(!data||data.length!==FEE_KEYS.length)throw Error('Preistabelle nicht vollständig verfügbar.');
      const next:Record<number,number|null>={};
      for(const row of data){
        const code=Number(row.code),amount=row.amount===null?null:Number(row.amount);
        if(!Number.isInteger(code)||!FEE_KEYS.some(k=>k===code)||Object.prototype.hasOwnProperty.call(next,code)||(amount!==null&&(!Number.isFinite(amount)||amount<0)))throw Error('Ungültige Sollbeträge.');
        next[code]=amount;
      }
      if(active.current&&ticket===serial.current){setFees(next);setError('');}
    } catch(e){if(active.current&&ticket===serial.current){setFees(null);setError(errorText(e));}}
  }
  useEffect(()=>{
    active.current=true;void reload();
    const timer=window.setInterval(()=>void reload(),20000);
    return()=>{active.current=false;serial.current++;window.clearInterval(timer);};
  },[]);
  async function save(code:number,amount:number|null,previous:number|null){
    let q=client!.from(table).update({amount}).eq('code',code);
    q=previous===null?q.is('amount',null):q.eq('amount',previous);
    const {data,error}=await q.select('code,amount').maybeSingle();
    if(error)throw error;
    if(!data){await reload();throw Error('Der Sollbetrag wurde zwischenzeitlich geändert oder der Zugriff fehlt. Bitte erneut versuchen.');}
    // Erst nach bestätigter Speicherung aktualisieren. Laufende Leseanfragen verwerfen.
    serial.current++;
    if(active.current)setFees(old=>old?{...old,[code]:amount}:old);
    await reload();
  }
  return {fees,error,reload,save};
}

type FeeController=ReturnType<typeof useFees>;
export function FeesLegend({controller,isAdmin}:{controller:FeeController;isAdmin:boolean}){
  const {fees,error,save,reload}=controller;
  const renderFee=(key:number,label:string)=>isAdmin&&fees
    ? <FeeEditor code={key} label={label} value={feeFor(fees,key)} save={save}/>
    : <span className="fee-readonly">{feeFor(fees,key)===null?'—':money(feeFor(fees,key)!)}</span>;
  return <>
    <p className="muted fee-hint">Sollbetrag pro Anmeldung · {isAdmin?'Nur der Hauptadmin kann die Beträge ändern. Leeres Feld = nicht festgelegt.':'Nur Anzeige.'}</p>
    {error&&<div className="notice error">Sollbeträge nicht verfügbar. <button className="outline compact" onClick={()=>void reload()}>Erneut laden</button></div>}
    {!fees&&!error&&<p className="muted">Sollbeträge werden geladen …</p>}
    <div className="legend-list fee-legend">
      {affiliations.map((a,i)=><div key={i}><span className="code">{i+1}</span><span className="fee-description">{a.join(' · ')}</span>{renderFee(i+1,`Kürzel ${i+1}`)}</div>)}
    </div>
    <section className="fee-exceptions" aria-label="Sonderbeträge PTO25">
      <h3>Sonderbeträge · PTO25</h3>
      <div className="legend-list fee-legend">
        <div><span className="code">1</span><span className="fee-description">PTO25 · {affiliations[0].join(' · ')}</span>{renderFee(PTO25_MEMBER_FEE,'PTO25, Kürzel 1')}</div>
        <div><span className="code">4</span><span className="fee-description">PTO25 · {affiliations[3].join(' · ')}</span>{renderFee(PTO25_STUDENT_FEE,'PTO25, Kürzel 4')}</div>
      </div>
      <p className="muted fee-hint">Für PTO25 mit Kürzel 1 oder 4 gilt ausschließlich der jeweilige Sonderbetrag. Ist er leer, fehlt der Sollbetrag. Alle anderen Zugehörigkeiten verwenden die normalen Beträge.</p>
    </section>
    <section className="fee-exceptions" aria-label="Sonderbeträge LEB25">
      <h3>Sonderbeträge · LEB25</h3>
      <div className="legend-list fee-legend">
        <div><span className="code">1</span><span className="fee-description">LEB25 · {affiliations[0].join(' · ')}</span>{renderFee(LEB25_MEMBER_FEE,'LEB25, Kürzel 1')}</div>
        <div><span className="code">4</span><span className="fee-description">LEB25 · {affiliations[3].join(' · ')}</span>{renderFee(LEB25_STUDENT_FEE,'LEB25, Kürzel 4')}</div>
      </div>
      <p className="muted fee-hint">Für LEB25 mit Kürzel 1 oder 4 gilt ausschließlich der jeweilige Sonderbetrag. Ist er leer, fehlt der Sollbetrag. Alle anderen Zugehörigkeiten verwenden die normalen Beträge.</p>
    </section>
    <p className="muted fee-hint">Die Sollsumme oben berücksichtigt nur Anmeldungen mit gesetztem Bezahlt-Haken. Bereits eingetragene Zahlungen bleiben unverändert.</p>
  </>;
}
function FeeEditor({code,label,value,save}:{code:number;label:string;value:number|null;save:FeeController['save']}){
  const format=(n:number|null)=>n===null?'':n.toFixed(2).replace('.',',');
  const [draft,setDraft]=useState(format(value));
  const [base,setBase]=useState(value);
  const [dirty,setDirty]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{if(!dirty&&!busy){setDraft(format(value));setBase(value);}},[value,dirty,busy]);
  async function submit(){
    if(busy||!dirty)return;
    try{
      const amount=parseFee(draft);
      setBusy(true);setError('');
      if(amount!==base)await save(code,amount,base);
      setDirty(false);
    }catch(e){setError(errorText(e));}finally{setBusy(false);}
  }
  return <div className="fee-editor"><form onSubmit={e=>{e.preventDefault();void submit();}}><input aria-label={`Sollbetrag für ${label} in Euro`} inputMode="decimal" placeholder="—" value={draft} disabled={busy} onChange={e=>{setDraft(e.target.value);setDirty(true);setError('');}}/><button className="outline compact" disabled={!dirty||busy}>{busy?'…':'OK'}</button></form>{error&&<small role="alert" className="fee-error">{error} <button type="button" className="plain compact" onClick={()=>{setDirty(false);setError('');}}>Zurücksetzen</button></small>}</div>;
}
