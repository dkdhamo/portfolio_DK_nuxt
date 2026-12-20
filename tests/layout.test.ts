import test from 'node:test'
import assert from 'node:assert/strict'
import {initialLayout, groupKeys, visible, validLayout} from '../shared/layout'
import {defaults,validHome} from '../shared/home'

test('legacy homepage order, visibility and publication remain compatible',()=>{
  const home={...defaults,sections:['Background','Impact','Applied AI'],hidden:['Impact']}
  const layout=initialLayout(home)
  assert.ok(validHome(home))
  assert.deepEqual(visible(layout,'homepage'),['intro','background','ai','connect'])
  assert.ok(validHome({...home,layout}))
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
