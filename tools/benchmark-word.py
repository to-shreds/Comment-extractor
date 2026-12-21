"""Run after npm run build with python-docx, lxml and Playwright Chromium installed.
One warmup and five timed Word saves per synthetic document. Columns in ms
are verification, package construction and total until download handoff.
Page starts are explicit. These files have not been paginated in desktop Word.
"""
import docx,zipfile,io
from pathlib import Path
import os,tempfile
work= tempfile.TemporaryDirectory()
root=Path(work.name)
os.chdir(root)
from lxml import etree as et
for pages,n in [(20,1),(100,2),(300,2),(600,4)]:
 d=docx.Document();d.core_properties.author='Original Creator'
 t=io.BytesIO();d.save(t)
 w='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
 a=['<w:document xmlns:w="'+w+'"><w:body>'];b=['<w:comments xmlns:w="'+w+'">'];ids=[];ext=[]
 for j in range(pages):
  a.append('<w:p><w:pPr>'+('<w:pageBreakBefore/>' if j else '')+'</w:pPr><w:r><w:t>Section '+str(j+1)+'</w:t></w:r></w:p>')
  for k in range(10):
   text=('Coverage under this example plan begins when the participant satisfies the eligibility requirements. The administrator reviews each request and provides written notice of the decision. ' if k%2 else 'The agreement applies to services provided during the period shown in Schedule A. Each party keeps a copy of the records for the stated period. ')
   i=j*n+k
   a.append('<w:p><w:pPr><w:spacing w:after="25"/></w:pPr>')
   if k<n:
    attrs=f'w:id="{i}" w:author="Reviewer {i%3}" w:date="2025-08-01T12:{i%60:02}:00Z"'
    a.append(f'<w:commentRangeStart w:id="{i}"/><w:r><w:t>Clause {i}. </w:t></w:r><w:commentRangeEnd w:id="{i}"/><w:r><w:commentReference w:id="{i}"/></w:r><w:ins {attrs}><w:r><w:t>Revised </w:t></w:r></w:ins>')
    b.append(f'<w:comment {attrs}><w:p xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" w14:paraId="{10000+i:08X}"><w:r><w:t>Check the reference to section {i+1} and confirm timing.</w:t></w:r></w:p></w:comment>')
    ids.append(f'<c:commentId c:paraId="{10000+i:08X}" c:durableId="{20000+i:08X}"/>')
    ext.append(f'<x:commentExtensible x:durableId="{20000+i:08X}" x:dateUtc="2025-08-01T12:{i%60:02}:00Z"/>')
   a.append('<w:r><w:t>'+text+'</w:t></w:r></w:p>')
 a.append('</w:body></w:document>');b.append('</w:comments>')
 files={'comments':(''.join(b),'http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments','application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml'),'commentsIds':('<c:commentsIds xmlns:c="http://schemas.microsoft.com/office/word/2016/wordml/cid">'+''.join(ids)+'</c:commentsIds>','http://schemas.microsoft.com/office/2016/09/relationships/commentsIds','application/vnd.openxmlformats-officedocument.wordprocessingml.commentsIds+xml'),'commentsExtensible':('<x:commentsExtensible xmlns:x="http://schemas.microsoft.com/office/word/2018/wordml/cex">'+''.join(reversed(ext))+'</x:commentsExtensible>','http://schemas.microsoft.com/office/2018/08/relationships/commentsExtensible','application/vnd.openxmlformats-officedocument.wordprocessingml.commentsExtensible+xml')}
 with zipfile.ZipFile(t) as z,zipfile.ZipFile('b%d.docx'%pages,'w',zipfile.ZIP_DEFLATED) as out:
  for key in z.namelist():
   data=z.read(key)
   if key=='word/document.xml':data=''.join(a)
   if key=='[Content_Types].xml':data=data.decode().replace('</Types>',''.join(f'<Override PartName="/word/{p}.xml" ContentType="{q[2]}"/>'for p,q in files.items())+'</Types>')
   if key=='word/_rels/document.xml.rels':data=data.decode().replace('</Relationships>',''.join(f'<Relationship Id="{p}" Type="{q[1]}" Target="{p}.xml"/>'for p,q in files.items())+'</Relationships>')
   out.writestr(key,data)
  for p,q in files.items():out.writestr('word/'+p+'.xml',q[0])
import struct,zlib,random
def chunk(key,body):
 return struct.pack('>I',len(body))+key+body+struct.pack('>I',zlib.crc32(key+body))
rng=random.Random(123)
with zipfile.ZipFile('b100.docx') as orig,zipfile.ZipFile('bmedia.docx','w',zipfile.ZIP_DEFLATED) as dst:
 for name in orig.namelist():
  data=orig.read(name)
  if name=='[Content_Types].xml':data=data.decode().replace('</Types>','<Default Extension="png" ContentType="image/png"/></Types>')
  if name=='word/_rels/document.xml.rels':data=data.decode().replace('</Relationships>',''.join(f'<Relationship Id="image{i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image{i}.png"/>' for i in range(5))+'</Relationships>')
  if name=='word/document.xml':
   data=data.decode()
   for i in range(5):data=data.replace('Section '+str(1+20*i)+'</w:t></w:r>',f'Section {1+20*i}</w:t></w:r><w:r><w:pict xmlns:v="urn:schemas-microsoft-com:vml" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><v:shape id="shape{i}" style="width:40pt;height:40pt"><v:imagedata r:id="image{i}"/></v:shape></w:pict></w:r>')
  dst.writestr(name,data)
 for i in range(5):
  png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',1024,1024,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(b''.join(b'\0'+rng.randbytes(3072) for y in range(1024))))+chunk(b'IEND',b'')
  dst.writestr(f'word/media/image{i}.png',png)

import http.server,threading,os,statistics,time,json,sys
from playwright.sync_api import sync_playwright
from pathlib import Path
from zipfile import ZipFile
os.chdir(Path(__file__).resolve().parents[1]/'dist')
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=os.environ.get('CHROME_BIN'))
 print(br.version,flush=True)
 for pages in [20,100,300,600,'media']:
  p=br.new_page(timezone_id='America/New_York',service_workers='block')
  p.set_default_timeout(18000)
  p.on('pageerror',lambda e:print('ERROR',e,flush=True))
  p.goto(f'http://127.0.0.1:{srv.server_port}/')
  p.wait_for_selector('#linear-upload')
  p.set_input_files('#home-word-file-input',str(root/f'b{pages}.docx'))
  p.wait_for_selector('#linear-filename')
  p.evaluate('''()=>{window.CommentMasterWord.workflowRename({name:'Test Reviewer'});window.CommentMasterWord.workflowDates({mode:'shift',minutes:60,scope:'all'})}''')
  print(pages,p.inner_text('#linear-document-counts'),flush=True)
  a=[]
  for i in range(6):
   p.evaluate('''()=>{window.started=performance.now();window.finished=null;window.CommentMasterWord.saveCurrent().then(r=>{r.total=performance.now()-window.started;window.finished=r}).catch(e=>window.finished={error:e.message})}''')
   deadline=time.monotonic()+180
   while not p.evaluate('Boolean(window.finished || document.querySelector("#cm-review").open)'):
    if time.monotonic()>deadline:raise TimeoutError(pages)
    time.sleep(0.04)
   r=p.evaluate('window.finished')
   if r is None:
    print(p.inner_text('#cm-review'),flush=True)
    p.click('#cm-details')
    print(p.inner_text('#cm-issues')[:500],flush=True);sys.exit(1)
   assert r.get('verified'),r
   if i:a.append([round(r['verifyMs'],1),round(r['buildMs'],1),round(r['total'],1)])
  print('times',a,'medians',list(map(statistics.median,zip(*a))),flush=True);p.close()
srv.shutdown()
