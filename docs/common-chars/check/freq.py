import zipfile,struct,json,sys
z=zipfile.ZipFile(sys.argv[1]); print([(i.filename,i.file_size) for i in z.infolist()])
name=next(n for n in z.namelist() if n.lower().endswith('.dbf')); b=z.read(name)
n,hl,rl=struct.unpack('<IHH',b[4:12]); fields=[]; p=32
while b[p]!=0x0d:
    f=b[p:p+32]; fields.append((f[:11].split(b'\0')[0].decode('big5hkscs','replace'),chr(f[11]),f[16])); p+=32
print(n,fields)
rows=[]
for i in range(n):
    r=b[hl+i*rl:hl+(i+1)*rl]; q=1; v=[]
    for _,_,w in fields: v.append(r[q:q+w].decode('big5hkscs','replace').strip()); q+=w
    rows.append(v)
print(rows[:4]); json.dump(rows,open(sys.argv[2],'w'),ensure_ascii=False)
