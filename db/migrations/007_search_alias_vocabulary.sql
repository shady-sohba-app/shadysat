-- Spelling and transliteration aids only (no catalogue data): Arabic spellings of receiver, and Arabic/English forms of the brand names the spec lists.
INSERT INTO search_aliases(term, alias) VALUES
 ('رسيفر','ريسيفر'),('رسيفر','receiver'),('ريسيفر','receiver'),
 ('ستارسات','starsat'),('ستار سات','starsat'),('تايجر','tiger'),('جيون','geant'),('جينت','geant'),('جيانت','geant'),
 ('ميديا ستار','mediastar'),('ميدياستار','mediastar'),('ايكو لينك','echolink'),('ايكولينك','echolink'),
 ('كيو ماكس','qmax'),('كيوماكس','qmax'),('سيناتور','senatore'),('سناتور','senatore'),('سامسات','samsat'),('سام سات','samsat')
ON CONFLICT DO NOTHING;
