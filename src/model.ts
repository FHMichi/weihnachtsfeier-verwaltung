export type Registration = {id:number;completed_on:string;name:string;affiliation:string;program:string;food:string;email:string;paid:boolean;amount:number|null;reminder_sent:boolean;confirmation_sent:boolean};
export type ImportRow = Omit<Registration,'paid'|'amount'|'reminder_sent'|'confirmation_sent'>;
export const affiliations = [
 ['Student:innen','Mitglied Club PTO oder Verein LEB/LEM'],
 ['Mitglied Club PTO oder Verein LEB/LEM'],
 ['Absolvent:innen','Mitglied Club PTO oder Verein LEB/LEM'],
 ['Student:innen'],['Bedienstete'],['Absolvent:innen'],['Bedienstete','Absolvent:innen'],['Bedienstete','Mitglied Club PTO oder Verein LEB/LEM']
];
const canonical = (a:string[])=>[...new Set(a.map(x=>x.trim()).filter(Boolean))].sort().join(';');
export function affiliationCode(value:string):number|null {const i=affiliations.findIndex(a=>canonical(a)===canonical(value.split(';')));return i<0?null:i+1;}
export function formatDate(s:string){return s.split('-').reverse().join('.');}
export function viennaToday(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Vienna',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
export function olderThan4(s:string,today=viennaToday()){return (Date.parse(today)-Date.parse(s))/86400000>4;}
export const money=(n:number)=>new Intl.NumberFormat('de-AT',{style:'currency',currency:'EUR'}).format(n);
