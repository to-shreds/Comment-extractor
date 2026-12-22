self.onmessage=({data:{tests,texts}})=>{
 try{
  let count=0;
  const result=tests.map(c=>{
   const pattern=new RegExp(c.value,c.sensitive?'gu':'giu');
   return texts.map(text=>{
    const matches=[];
    for(const m of text.matchAll(pattern)){
     if(++count>20000)throw Error('Too many regex results. Narrow the pattern.');
     if(!m[0])throw Error('Use a regex that consumes at least one character.');
     matches.push({i:m.index,end:m.index+m[0].length,groups:m.slice(),named:m.groups});
    }
    return matches;
   });
  });
  postMessage({result});
 }catch(e){postMessage({error:e.message})}
};
