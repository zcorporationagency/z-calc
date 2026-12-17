'use strict';
const {Database}=require('./database');const {HistoryStore}=require('./history');const {VariableStore}=require('./variables');const {SettingsStore}=require('./settings');const {SessionStore}=require('./session');
function createStorage(options={}){const db=new Database(options.file);db.load();return{db,history:new HistoryStore(db,options.historyLimit||1000),variables:new VariableStore(db),settings:new SettingsStore(db),session:new SessionStore(db),export:()=>db.export(),import:(s,o)=>db.import(s,o)};}
module.exports={createStorage,Database,HistoryStore,VariableStore,SettingsStore,SessionStore};
