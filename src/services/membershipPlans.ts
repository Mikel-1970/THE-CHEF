/** Commercial proposal. Billing and quotas stay disabled until backend activation. */
export const MEMBERSHIP_PLANS=[
 {code:'free',name:'Gratuita',monthlyCents:0,annualCents:0,recipes:10,period:'lifetime',features:'Tres recetas de cada tipo y diez usos iniciales de recetas con IA.'},
 {code:'economy',name:'Plan Economy',monthlyCents:399,annualCents:4499,recipes:5,period:'month',features:'Biblioteca completa y cinco generaciones de recetas con IA al mes.'},
 {code:'pro',name:'Plan Pro',monthlyCents:599,annualCents:6499,recipes:30,period:'month',features:'Biblioteca completa y treinta generaciones de recetas con IA al mes.'},
 {code:'plus',name:'Plan Plus',monthlyCents:null,annualCents:null,recipes:null,period:'month',features:'En desarrollo: plan nutricional, agenda semanal y futuras funciones.'}
] as const;
export const formatPrice=(cents:number)=>new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(cents/100);
