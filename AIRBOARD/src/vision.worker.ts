import {FilesetResolver,HandLandmarker} from '@mediapipe/tasks-vision'
let model:HandLandmarker|undefined
self.onmessage=async({data})=>{
 let frame:ImageBitmap|undefined
 try{
  if(data.base){
   model=await HandLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(data.base+'wasm',true),{baseOptions:{modelAssetPath:data.base+'hand.task',delegate:'CPU'},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.6,minHandPresenceConfidence:.6,minTrackingConfidence:.6})
   self.postMessage({ready:true});return
  }
  frame=data.frame;if(!frame||!model)return
  const begin=performance.now(),result=model.detectForVideo(frame,data.time)
  const points=result.landmarks[0],score=result.handedness[0]?.[0]?.score??0
  self.postMessage({time:data.time,cost:performance.now()-begin,hand:points?{score,aspect:frame.width/frame.height,points:points.map(p=>({x:1-p.x,y:p.y,z:p.z}))}:undefined})
 }catch(e){self.postMessage({error:String(e)})}finally{frame?.close()}
}
