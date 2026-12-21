'use strict'
const get=id=>document.getElementById(id)
const shots=[...document.querySelectorAll('[data-mode]')]
for(const button of shots)button.onclick=()=>{
  const team=button.dataset.mode==='flow'
  for(const b of shots)b.setAttribute('aria-pressed',String(b===button))
  get('shot').src='assets/ade-pro-'+button.dataset.mode+'.png'
  get('shot').alt=team?'半自动协同的岗位分工与交接示例':'手动模式中的模型选择示例'
  get('legend').textContent=team?'02 / 02　协同开发与交接':'01 / 02　手动分派与模型选择'
}
get('zoomText').onclick=get('zoom').onclick=()=>{
  get('big').src=get('shot').src
  get('big').alt=get('shot').alt
  get('viewer').showModal()
}
get('close').onclick=()=>get('viewer').close()
get('viewer').onclick=e=>{if(e.target===get('viewer'))get('viewer').close()}
const stages=['需求','方案审批','开发与测试','验收']
const steps=[
  ['先说清楚交付目标','为新产品制作一个响应式首页，让访客能在手机和电脑上找到预约入口。','提交需求 →',['主 Agent','准备接收需求'],['产品经理','等待任务']],
  ['确认团队方案','产品经理建议首页包含产品说明、功能预览和预约按钮。请先审阅方案，再交给开发。','批准并交给开发 →',['产品经理','完成需求和验收清单'],['UI 设计','已提交桌面与手机布局']],
  ['核对岗位交接','开发在项目副本中实现页面。测试工程将分别检查桌面和手机布局，并点击预约入口。','查看测试结果 →',['前端开发','页面和预约表单已交接'],['测试工程','正在检查两个视口']],
  ['检查交付结果','示例检查已通过。首页在两种宽度下均可显示，点击预约后能进入表单。最终验收由你决定。','确认验收 ✓',['测试工程','布局、跳转、表单均通过'],['主 Agent','已汇总示例交付清单']],
  ['已验收','本轮演示结束。实际安装后，支持的网页任务可以打开本机预览并查看对应源码包。','再体验一次 ↻',['主 Agent','验收记录已归档'],['工作台','演示未生成或保存文件']]
]
let step=0,reviewed=false
function render(){
  const [title,description,next,...log]=steps[step]
  get('stages').replaceChildren(...stages.map((text,i)=>{
    const span=document.createElement('span')
    span.textContent=text
    span.className=i<step?'past':i===step?'current':''
    return span
  }))
  get('stageName').textContent=title
  get('explain').textContent=reviewed&&step===1?'产品经理已补上小屏幕的验收条件，预约入口必须在手机首屏可见。请审阅修订后的方案。':description
  get('log').replaceChildren(...log.map(([who,action])=>{
    const row=document.createElement('div'),b=document.createElement('b')
    b.textContent=who
    row.append(b,action)
    return row
  }))
  get('next').textContent=next
  get('revise').hidden=step!==3&&(step!==1||reviewed)
}
get('revise').onclick=()=>{step=1;reviewed=true;render();get('next').focus()}
get('reset').onclick=()=>{step=0;reviewed=false;render()}
get('next').onclick=()=>{step=(step+1)%steps.length;if(!step)reviewed=false;render()}
get('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(get('cmd').textContent);get('copy').textContent='已复制'}
  catch{
    const range=document.createRange();range.selectNodeContents(get('cmd'))
    const selection=window.getSelection()
    selection.removeAllRanges();selection.addRange(range)
    get('copy').textContent='已选中，请复制'
  }
  setTimeout(()=>get('copy').textContent='复制命令',2200)
}
render()
