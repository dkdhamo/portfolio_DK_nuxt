import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeLayout, initialLayout, groupKeys, visible, validLayout} from '../shared/layout'
import {upgradeHome,validHome} from '../shared/home'

test('legacy homepage order and visibility carry over',()=>{
  const old={sections:['Background','Impact','Applied AI'],hidden:['Impact']}
  assert.deepEqual(visible(initialLayout(old),'homepage'),['intro','projects','scenes','background','ai','connect'])
  assert.ok(validHome(upgradeHome(old)))
})
test('a saved layout keeps its choices when slots are added or removed',()=>{
  const saved={blocks:{homepage:{order:['intro','background','impact','ai','connect'],hidden:['ai']},hero:{order:['introduction','portrait'],hidden:[]}},copy:{projects:'My work',tour:'gone'}}
  const layout=normalizeLayout(saved)
  assert.ok(validLayout(layout))
  assert.equal(layout.copy.projects,'My work')
  assert.ok(!visible(layout,'homepage').includes('ai'))
  assert.equal(layout.blocks.hero.order[0],'introduction')
  assert.ok(layout.blocks.homepage.order.includes('tests'))
  assert.ok(validLayout(normalizeLayout(null)))
})
test('a text that was never edited takes the new wording, an edited one stays',()=>{
  const read=(ask:string)=>normalizeLayout({blocks:{},copy:{ask}}).copy.ask
  assert.equal(read('Send a request through my work'),initialLayout().copy.ask)
  assert.equal(read('Ask me something'),'Ask me something')
})
test('a footer saved before it had links gets them between its two lines',()=>{
  const saved={blocks:{...initialLayout().blocks,footer:{order:['identity','copyright'],hidden:['copyright']}},copy:{}}
  const layout=normalizeLayout(saved)
  assert.deepEqual(layout.blocks.footer,{order:['identity','links','copyright'],hidden:['copyright']})
  assert.deepEqual(visible(layout,'footer'),['identity','links'])
  assert.ok(validLayout(layout))
})
test('every placement group accepts new order and rejects duplicate or unknown slots',()=>{
  for (const key of groupKeys) {
    const layout=initialLayout()
    const {order}=layout.blocks[key]
    order.reverse()
    assert.ok(validLayout(layout))
    order[0]=order[1]!
    assert.ok(!validLayout(layout))
    order[0]='injected'
    assert.ok(!validLayout(layout))
  }
})
test('navigation and required content cannot disappear on publication',()=>{
  const value=initialLayout()
  value.blocks.navigation.hidden=['contact']
  assert.ok(!validLayout(value))
  value.blocks.navigation.hidden=[]
  value.blocks.contact.hidden=['channels','form']
  assert.ok(!validLayout(value))
  value.blocks.contact.hidden=['form']
  assert.ok(validLayout(value))
  value.copy.contact=''
  assert.ok(!validLayout(value))
  assert.ok(validLayout(value,true))
  value.copy.contact='x'.repeat(91)
  assert.ok(!validLayout(value))
})
