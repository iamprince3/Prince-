import {describe,it,expect} from 'vitest'
import {CalibrationWindow} from '../src/gesture'
describe('Calibration lifecycle',()=>{
 it('expires in bounded wall time even without camera samples',()=>{const c=new CalibrationWindow(1000,18000);expect(c.timedOut(1000)).toBe(false);expect(c.timedOut(18999)).toBe(false);expect(c.timedOut(19000)).toBe(true)})
 it('successful calibration does not later time out',()=>{const c=new CalibrationWindow(0,100);c.session.phase='done';expect(c.timedOut(1000)).toBe(false)})
})
