import * as XLSX from 'xlsx';
import {affiliationCode,formatDate,type ImportRow,type Registration} from './model';
const required=['ID','Fertigstellungszeit','Ihr Vor- und Nachname','Art der Zugehörigkeit','Studiengang (inkl. Jahrgang)','Essenspräferenz','E-Mail2'];
const clean=(v:unknown)=>String(v??'').trim();
function iso(y:number,m:number,d:number){const s=`${String(y).padStart(4,'0')}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;const dt=new Date(s+'T00:00:00Z');if(!Number.isFinite(dt.getTime())||dt.toISOString().slice(0,10)!==s)throw Error('Ungültiges Datum');return s;}
export function parseDate(v:unknown,date1904=false):string {
 if(typeof v==='number'){const d=XLSX.SSF.parse_date_code(v,{date1904});if(d)return iso(d.y,d.m,d.d);}
 if(v instanceof Date)return iso(v.getUTCFullYear(),v.getUTCMonth()+1,v.getUTCDate());
 const s=clean(v);let m=s.match(/^(\d{4})-(\d{2})-(\d{2})(?:\s|T|$)/);if(m)return iso(+m[1],+m[2],+m[3]);
 m=s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s|$)/);if(m)return iso(+m[3],+m[2],+m[1]);
 m=s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{2})(?:\s|$)/);if(m)return iso(2000+ +m[3],+m[1],+m[2]);
 m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s|$)/);if(m)return iso(+m[3],+m[1],+m[2]);
 throw Error('Ungültiges Datumsformat: '+s);
}
export function readImport(buffer:ArrayBuffer|Uint8Array){
 const wb=XLSX.read(buffer,{type:'array',cellDates:false,nodim:true});
 let matrix:unknown[][]|undefined;
 for(const name of wb.SheetNames){const ws=wb.Sheets[name];if(!ws['!ref'])continue;const range=XLSX.utils.decode_range(ws['!ref']); // Manche Forms-Exporte enthalten einen falschen Dimensionsbereich.
 for(const key of Object.keys(ws)){if(!/^[A-Z]+[0-9]+$/.test(key))continue;const c=XLSX.utils.decode_cell(key);range.e.r=Math.max(range.e.r,c.r);range.e.c=Math.max(range.e.c,c.c);}
 const data=XLSX.utils.sheet_to_json<unknown[]>(ws,{header:1,raw:true,defval:'',range});if(data.some(row=>required.every(h=>row.map(clean).includes(h)))){matrix=data;break;}}
 if(!matrix)throw Error('Keine Tabelle mit den erwarteten Microsoft-Forms-Spalten gefunden.');
 const header=matrix.findIndex(row=>required.every(h=>row.map(clean).includes(h)));const idx=required.map(h=>matrix![header].map(clean).indexOf(h));
 const rows:ImportRow[]=[];const errors:string[]=[];const seen=new Set<number>();
 for(let i=header+1;i<matrix.length;i++){const r=matrix[i];if(!r||r.every(v=>clean(v)===''))continue;const [id,date,name,affiliation,program,food,email]=idx.map(j=>r[j]);try{const n=Number(clean(id));if(!Number.isSafeInteger(n)||n<=0)throw Error('ID fehlt oder ungültig');if(seen.has(n))throw Error('ID doppelt in der Datei: '+n);if(!clean(name)||!clean(email)||!clean(affiliation))throw Error('Name, Mail oder Zugehörigkeit fehlt');const row={id:n,completed_on:parseDate(date,Boolean(wb.Workbook?.WBProps?.date1904)),name:clean(name),affiliation:clean(affiliation),program:clean(program),food:clean(food),email:clean(email)};seen.add(n);rows.push(row);}catch(e){errors.push(`Zeile ${i+1}: ${e instanceof Error?e.message:String(e)}`);}}
 return {rows,errors,unknown:rows.filter(r=>affiliationCode(r.affiliation)===null).length};
}
export function exportRows(rows:Registration[]){const data=rows.map(r=>({'ID':r.id,'Fertigstellung':formatDate(r.completed_on),'Name':r.name,'Zugehörigkeit':r.affiliation,'Zugehörigkeit Kürzel':affiliationCode(r.affiliation)??'Unbekannt','Studiengang':r.program,'Essenspräferenz':r.food,'Mail':r.email,'Bezahlt?':r.paid,'Bezahlter Betrag':r.amount??'','Erinnerungsmail':r.reminder_sent,'Zahlungseingangsmail':r.confirmation_sent}));const ws=XLSX.utils.json_to_sheet(data);ws['!cols']=[8,15,28,58,18,15,18,42,12,18,20,23].map(wch=>({wch}));const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Anmeldungen Clean');XLSX.writeFile(wb,'Anmeldungen-Clean.xlsx');}
