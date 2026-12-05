// TEST FIXTURES ONLY. Used by tests against throwaway databases, never by the real database.
export async function seedFixtures(db) {
  const q = (s, a) => db.query(s, a);
await q(`INSERT INTO manufacturers(id,slug,name_en,name_ar) VALUES (1,'starsat','Starsat','ستارسات'),(2,'tiger','Tiger','تايجر'),(3,'geant','Geant','جيون')`);
await q(`INSERT INTO chipsets(id,slug,name) VALUES (1,'gx6605s','GX6605S'),(2,'hi3716','Hi3716')`);
await q(`INSERT INTO receivers(id,manufacturer_id,slug,commercial_name_en,commercial_name_ar,chipset_id,status,device_type) VALUES
 (1,1,'starsat-2000-hd-extreme','Starsat 2000 HD Extreme','ستارسات 2000 اتش دي اكستريم',1,'published','receiver'),
 (2,2,'tiger-t3000','Tiger T3000','تايجر تي 3000',2,'published','receiver'),
 (3,3,'geant-gn-777','Geant GN-777',NULL,1,'published','receiver'),
 (4,1,'starsat-draft','Starsat Hidden Draft',NULL,1,'draft','receiver')`);
await q(`INSERT INTO hardware_versions(receiver_id,hw_version,board_code) VALUES (1,'V2','GX6605S-V2')`);
await q(`INSERT INTO stored_files(id,original_filename,extension,size_bytes,sha256,storage_mode,storage_key,availability) VALUES
 (1,'starsat2000_v2.15.bin','bin',8388608,repeat('a',64),'local','k1','available'),
 (2,'starsat_channels_2026.abs','abs',204800,repeat('b',64),'local','k2','available'),
 (3,'tiger_boot.bin','bin',524288,repeat('c',64),'local','k3','unavailable'),
 (4,'tiger_t3000_dump.bin','bin',8388608,repeat('d',64),'local','k4','available')`);
await q(`INSERT INTO firmware_files(id,stored_file_id,receiver_id,title_en,title_ar,version,release_date,description_ar,status) VALUES
 (1,1,1,'Starsat 2000 HD Extreme Software','سوفت ستارسات 2000 اكستريم','2.15','2026-03-01','تحديث يحسن استقرار القنوات','published'),
 (2,NULL,1,'Starsat 2000 HD Extreme Software','سوفت ستارسات 2000 اكستريم','2.10','2025-11-01',NULL,'published'),
 (3,NULL,2,'Tiger T3000 Software','سوفت تايجر','1.80','2026-01-10',NULL,'review')`);
await q(`INSERT INTO channel_files(id,stored_file_id,receiver_id,title_en,title_ar,version,updated_on,kind,status) VALUES (1,2,1,'Starsat 2000 sorted channel list','ملف قنوات ستارسات مرتب','2026-05','2026-05-05','sorted','published')`);
await q(`INSERT INTO boot_files(id,stored_file_id,receiver_id,title_en,title_ar,kind,status) VALUES (1,3,2,'Tiger T3000 bootloader','بوت تايجر','bootloader','published')`);
await q(`INSERT INTO dump_files(id,stored_file_id,receiver_id,title_en,title_ar,flash_ic,status) VALUES (1,4,2,'Tiger T3000 full dump','دمب كامل تايجر','25Q64','published')`);
await q(`INSERT INTO tutorials(id,slug,title_en,title_ar,summary_ar,status) VALUES (1,'t1','How to update receiver by USB','طريقة تحديث الرسيفر بالفلاشة','خطوات تحديث الرسيفر من USB','published')`);
await q(`INSERT INTO troubleshooting_articles(id,slug,title_en,title_ar,symptoms_ar,status) VALUES (1,'ts1','Receiver stuck on boot','الجهاز عالق على بوت','الشاشة ثابتة على كلمة BOOT','published')`);
await q(`INSERT INTO file_compatibility(kind,file_id,receiver_id,status,evidence) VALUES ('firmware',1,1,'confirmed','test fixture: tested by author on this model')`);
}
