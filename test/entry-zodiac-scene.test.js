import { it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { createEntryZodiacReference } from '../src/lib/components/entry-zodiac-reference.js';
import { installEntryZodiacBrowser } from './fixtures/entry-zodiac-browser.js';

it('matches the supplied v7 particle geometry, mesh and paint operations', async () => {
 const html=await readFile('docs/specs/references/particles-v7/index.html','utf8');
 const source=await readFile('docs/specs/references/particles-v7/sky.js','utf8');
 for (const [width,height] of [[1440,900],[390,844]]) {
  const original=new JSDOM(html,{pretendToBeVisual:true,runScripts:'outside-only',url:'https://example.test/'});
  const adapted=new JSDOM('<canvas></canvas>',{pretendToBeVisual:true});
  const a=original.window,b=adapted.window;
  for(const view of [a,b]) {view.innerWidth=width;view.innerHeight=height;}
  const old=installEntryZodiacBrowser(a),current=installEntryZodiacBrowser(b);
  const oldCanvas=a.document.querySelector('#sky'),canvas=b.document.querySelector('canvas');
  Object.defineProperties(oldCanvas,{clientWidth:{value:width},clientHeight:{value:height}});
  a.eval(source+'\nwindow.drawReference=draw;');
  const engine=createEntryZodiacReference(canvas);
  const operations=(calls,target)=>calls.filter(call=>call.canvas===target).map(call=>({method:call.method,args:call.method==='drawImage'?call.args.slice(1):call.args,alpha:call.alpha,color:call.color,stroke:call.stroke}));
  for(const dt of [0,1,1,1,2,1]) {
   old.calls.length=0;current.calls.length=0;
   a.drawReference(dt);engine.draw(dt);
   assert.deepEqual(operations(current.calls,canvas),operations(old.calls,oldCanvas));
  }
  assert.deepEqual(engine.counts,width===1440?{glyphs:56,stars:188}:{glyphs:24,stars:109});
  engine.dispose();a.close();b.close();
 }
});
