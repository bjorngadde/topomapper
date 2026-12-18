import test from 'node:test';
import assert from 'node:assert/strict';
import {despikeHeights} from '../src/lib/terrain.js';

const grid=(rows,cols,f)=>Float32Array.from({length:rows*cols},(_,i)=>f(Math.floor(i/cols),i%cols));

test('removes single needles and small clusters but keeps a gentle hill',()=>{
  const rows=40,cols=40;
  const hill=(r,c)=>60*Math.exp(-((r-20)**2+(c-20)**2)/80);
  const h=grid(rows,cols,hill);
  h[5*cols+5]+=400;               // lone needle
  for(const [r,c] of [[30,30],[30,31],[31,30],[31,31]])h[r*cols+c]+=250; // 2×2 cluster
  h[10*cols+30]-=300;             // pit
  const removed=despikeHeights(h,rows,cols,17);
  assert.equal(removed,6);
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)assert.ok(Math.abs(h[r*cols+c]-hill(r,c))<5,`sample ${r},${c}`);
});

test('keeps a sharp summit on a coarse mountain grid',()=>{
  const rows=21,cols=21,peak=(r,c)=>4000-0.8*60*Math.hypot(r-10,c-10);
  const h=grid(rows,cols,peak);
  assert.equal(despikeHeights(h,rows,cols,60),0);
  assert.equal(h[10*cols+10],4000);
});

test('keeps a straight cliff',()=>{
  const rows=20,cols=20,cliff=(r,c)=>c<10?10:60;
  const h=grid(rows,cols,cliff);
  assert.equal(despikeHeights(h,rows,cols,17),0);
});
