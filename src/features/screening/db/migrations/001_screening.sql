CREATE TABLE IF NOT EXISTS screening_items (
  id INTEGER PRIMARY KEY,
  age_band TEXT NOT NULL CHECK (age_band IN ('6-8', '9-12')),
  domain TEXT NOT NULL,
  prompt TEXT NOT NULL,
  options_json TEXT NOT NULL,
  answer_index INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1
);
INSERT OR IGNORE INTO screening_items(id,age_band,domain,prompt,options_json,answer_index) VALUES
(1,'6-8','Sound play','Which word starts with the same sound as sun?','["sock","moon","fish"]',0),
(2,'6-8','Letter sounds','What sound does the letter m make?','["/s/","/m/","/t/"]',1),
(3,'6-8','Word reading','Which word rhymes with cat?','["cup","hat","dog"]',1),
(4,'6-8','Word reading','Choose the word that says map.','["map","mop","nap"]',0),
(5,'6-8','Sound play','How many sounds are in sun?','["2","3","4"]',1),
(6,'6-8','Letter sounds','Which letter makes the first sound in fish?','["f","s","p"]',0),
(7,'6-8','Word reading','Which word is the same as the picture clue: a pet that says meow?','["cat","cap","can"]',0),
(8,'6-8','Sound play','What word do you get when you put /s/ /a/ /t/ together?','["sat","set","sit"]',0),
(9,'9-12','Sound play','Which word has the same vowel sound as team?','["head","dream","bread"]',1),
(10,'9-12','Letter patterns','Choose the word with the same ending pattern as bright.','["flight","bring","brought"]',0),
(11,'9-12','Word reading','What does the prefix re- mean in reread?','["again","before","not"]',0),
(12,'9-12','Word reading','Which word completes the sentence: The puppy ___ under the table.','["crawled","craled","crawld"]',0),
(13,'9-12','Sound play','How many syllables are in remember?','["2","3","4"]',1),
(14,'9-12','Letter patterns','Which spelling completes the word: n__ght?','["ite","ight","ightt"]',1),
(15,'9-12','Word reading','Choose the word that means to look over something again.','["review","remove","return"]',0),
(16,'9-12','Sound play','Which word begins with a consonant blend?','["stop","ship","thin"]',0);
