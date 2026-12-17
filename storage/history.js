'use strict';
class HistoryStore{constructor(db,limit=1000){this.db=db;this.limit=limit;}list(){return this.db.get('history',[]).slice();}add(entry){const rows=this.list();rows.push({...entry,timestamp:entry.timestamp||new Date().toISOString()});this.db.set('history',rows.slice(-this.limit));this.db.set('recent',rows.slice(-20));return rows.at(-1);}clear(){this.db.set('history',[]);this.db.set('recent',[]);}last(n=10){return this.list().slice(-n);}}
module.exports={HistoryStore};
