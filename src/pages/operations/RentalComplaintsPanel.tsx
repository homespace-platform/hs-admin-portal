import {useCallback,useEffect,useRef,useState} from "react";
import {toast} from "sonner";
import {adminComplaintService as service,type AttentionRow} from "@/services/admin-complaint.service";
import storageService from "@/services/storage.service";
import {getApiErrorMessage} from "@/utils/apiError";
import {useAuth} from "@/features/auth/useAuth";
import { PERMISSIONS } from "@/config/permissions";
import { useHasPermission } from "@/hooks/usePermission";
import {complaintCategories,complaintStages,type ComplaintCase,type ComplaintAction} from "@/types/complaint.type";
import ComplaintHistory from "@/components/complaint/ComplaintHistory";
import {useSearchParams} from "react-router-dom";
import {usePersonalNotifications} from "@/features/notifications/personalNotificationContext";
import { PolicyNotice } from "@/components/common/PolicyDialog";
const button="rounded-lg border px-3 py-2 text-sm disabled:opacity-50";
const date=(value?:string)=>value?new Date(value).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"—";
const attentionLabels:Record<string,string> = {
  DRAFT:"Hóa đơn chưa phát hành", TERMINATION:"Chờ xử lý chấm dứt", COMPLAINT:"Khiếu nại", RECEIPT:"Xác nhận nhận tiền", PAYMENT:"Khoản chưa thanh toán", SIGNATURE:"Chờ ký",
  MANAGEMENT:"Dừng hoặc bật lại hóa đơn", HANDOVER:"Bàn giao nhà", SETTLEMENT:"Quyết toán cọc",
  EARLY_EXIT:"Trả nhà trước hạn", CANCELLATION:"Hủy thuê", RETURN:"Trả nhà"
};
function AttentionQueue({open}:{open:(id:string)=>Promise<void>}) {
  const [page,setPage]=useState(1);
  const [version,reload]=useState(0);
  const [rows,setRows]=useState<AttentionRow[]>([]);
  const [state,setState]=useState("loading");
  useEffect(()=>{
    let active=true;
    void service.attention(page).then(data=>{if(active){setRows(data);setState("ready");}})
      .catch(()=>{if(active)setState("error");});
    return ()=>{active=false;};
  },[page,version]);
  function load(target:number){setState("loading");setPage(target);reload(v=>v+1);}
  return <details className="rounded-xl border bg-card p-4">
    <summary className="cursor-pointer font-medium">Cần hỗ trợ · quá hạn từ 48 giờ</summary>
    <p className="my-3 text-sm text-muted-foreground">Liên hệ hai bên theo mã hồ sơ. Chỉ ghi nhận tiền hoặc bàn giao khi có xác nhận hợp lệ.</p>
    {state==="loading"?<p>Đang tải…</p>:state==="error"?<p role="alert">Chưa tải được danh sách hỗ trợ.</p>:
      rows.length===0?<p>Không có hồ sơ quá hạn trên trang này.</p>:rows.slice(0,25).map(row=>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t py-3 text-sm" key={row.kind+row.reference}>
        <div className="min-w-0 break-all"><strong>{attentionLabels[row.kind]??row.kind}</strong>
          <p>Hạn phản hồi {date(row.deadline)}</p><p className="text-xs text-muted-foreground">Mã hồ sơ {row.reference}</p>
          <p className="text-xs text-muted-foreground">Yêu cầu thuê {row.rentalId}</p></div>
        {row.kind==="COMPLAINT"?<button className={button} onClick={()=>void open(row.reference)}>Xem hồ sơ</button>:
          <button className={button} onClick={()=>void navigator.clipboard.writeText(row.contractId??row.rentalId)
            .then(()=>toast.success("Đã sao chép mã.")).catch(()=>toast.error("Không sao chép được mã."))}>
            {row.contractId?"Sao chép mã hợp đồng":"Sao chép mã yêu cầu"}</button>}
      </div>)}
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <button className={button} onClick={()=>load(page)}>Làm mới</button>
      <button className={button} disabled={page===1||state==="loading"} onClick={()=>load(page-1)}>Trước</button>
      <span>Trang {page}</span><button className={button} disabled={rows.length<=25||state!=="ready"} onClick={()=>load(page+1)}>Tiếp</button>
    </div>
  </details>;
}
export default function RentalComplaintsPanel(){
  const [outcome,setOutcome]=useState<NonNullable<ComplaintAction["outcome"]>>("RECORD_FINDING");
  const {profile}=useAuth();
  const canResolve=useHasPermission(PERMISSIONS.COMPLAINT_RESOLVE);
  // Evidence files need STORAGE_VIEW; the signed contract PDF is read through the contract admin API (CONTRACT_VIEW).
  const canStorage=useHasPermission(PERMISSIONS.STORAGE_VIEW),canContract=useHasPermission(PERMISSIONS.CONTRACT_VIEW);
  const [search]=useSearchParams();
  const caseId=search.get("caseId");
  const {version:notificationVersion}=usePersonalNotifications();
  const [rows,setRows]=useState<ComplaintCase[]>([]),[current,setCurrent]=useState<ComplaintCase|null>(null);
  const [status,setStatus]=useState("ESCALATED"),[category,setCategory]=useState(""),[overdue,setOverdue]=useState(false),[page,setPage]=useState(1),[hasMore,setHasMore]=useState(false);
  const [loading,setLoading]=useState(true),[error,setError]=useState(""),[busy,setBusy]=useState(false),[reason,setReason]=useState("");
  const [requestedFrom,setRequestedFrom]=useState("TENANT");
  const dialog=useRef<HTMLDialogElement>(null);
  const generation=useRef(0),detailScope=useRef(0),mutex=useRef(false);
  const lastNotification=useRef(notificationVersion);
  const refresh=useCallback(()=>{
    const token=++generation.current;
    return service.list({status:status||undefined,category:category||undefined,overdue:overdue||undefined,page})
      .then(result=>{if(token===generation.current){setRows(result.result);setHasMore(result.hasMore);setError("");}})
      .catch(cause=>{if(token===generation.current)setError(getApiErrorMessage(cause,"Không tải được danh sách khiếu nại."));})
      .finally(()=>{if(token===generation.current)setLoading(false);});
  },[status,category,overdue,page]);
  useEffect(()=>{const scope=generation;void refresh();return()=>{scope.current++;};},[refresh,notificationVersion]);
  useEffect(()=>{const scope=detailScope;return()=>{scope.current++;};},[]);
  useEffect(()=>{
    const scope=detailScope;
    if(!caseId||!/^[A-Za-z0-9_-]{1,100}$/.test(caseId)||profile?.role?.toUpperCase()!=="ADMIN")return;
    const token=++scope.current;
    void service.get(caseId).then(c=>{if(scope.current===token){setCurrent(c);setReason("");setOutcome("RECORD_FINDING");}})
      .catch(cause=>{if(scope.current===token)toast.error(getApiErrorMessage(cause,"Không có quyền hoặc hồ sơ không còn khả dụng."));});
    return()=>{scope.current++;};
  },[caseId,profile?.role]);
  useEffect(()=>{
    if(lastNotification.current===notificationVersion)return;
    lastNotification.current=notificationVersion;
    if(!current?.id||mutex.current)return;
    const scope=detailScope.current;
    void service.get(current.id).then(c=>{if(scope===detailScope.current)setCurrent(previous=>previous?.id===c.id&&c.revision>=previous.revision?c:previous);})
      .catch(()=>{/* Keep the current detail and entered reply; explicit reload remains available. */});
  },[notificationVersion,current?.id]);
  async function open(id:string){const token=++detailScope.current;setCurrent(null);setReason("");setOutcome("RECORD_FINDING");
    try{const c=await service.get(id);if(token===detailScope.current){setCurrent(c);}}
    catch(cause){if(token===detailScope.current)toast.error(getApiErrorMessage(cause,"Không tải được hồ sơ khiếu nại."));}
  }
  useEffect(()=>{
    const element=dialog.current;if(!current?.id||!element)return;
    if(!element.open)element.showModal();
    const overflow=document.body.style.overflow;document.body.style.overflow="hidden";
    return()=>{element.close();document.body.style.overflow=overflow;};
  },[current?.id]);
  const valid=reason.trim().length>=10&&reason.trim().length<=500;
  async function act(action:string){
    if(!current||mutex.current||!valid||!current.allowedActions.includes(action))return;
    if(action==="DECIDE"&&outcome!=="RECORD_FINDING"&&!window.confirm(
      "Đóng hồ sơ và trao quyền chấm dứt trong 7 ngày cho "+(outcome==="LANDLORD_FAVORED"?"chủ nhà":"người thuê")+"? Hết hạn mà chưa chọn thì hợp đồng tiếp tục. Khi họ chọn chấm dứt, "+
      (outcome==="LANDLORD_FAVORED"?"chủ nhà giữ phần cọc đang giữ.":"chủ nhà phải hoàn toàn bộ phần cọc đang giữ.")))return;
    const reviewed=current,scope=detailScope.current;mutex.current=true;setBusy(true);
    const payload:ComplaintAction={expectedRevision:reviewed.revision,reason:reason.trim()};
    if(action==="REQUEST_INFO")payload.requestedFrom=requestedFrom==="TENANT"?reviewed.tenantId:reviewed.landlordId;
    if(action==="DECIDE")payload.outcome=outcome;
    try{const c=await service.act(reviewed.id,action,payload);if(scope===detailScope.current){setCurrent(c);setReason("");setOutcome("RECORD_FINDING");}await refresh();toast.success("Đã cập nhật hồ sơ khiếu nại.");}
    catch(cause){toast.error(getApiErrorMessage(cause,"Kiểm tra lại phiên bản và điều kiện hồ sơ."));if(scope===detailScope.current)try{const c=await service.get(reviewed.id);if(scope===detailScope.current)setCurrent(c);}catch{/* Keep entered reason. */}}
    finally{mutex.current=false;setBusy(false);}
  }
  async function proof(id:string,source?:NonNullable<NonNullable<ComplaintCase["sources"]>[number]["documents"]>[number]){
    const tab=window.open("","_blank");if(!tab){toast.error("Vui lòng cho phép mở cửa sổ để xem chứng cứ.");return;}tab.opener=null;
    try{
      if(source?.purpose==="SIGNED_FINAL"){
        const blob=await service.sourcePdf(source);if(tab.closed)return;
        const url=URL.createObjectURL(blob);tab.location.href=url;setTimeout(()=>URL.revokeObjectURL(url),60000);
      }else{const url=await storageService.getAdminFileUrl(id);if(!tab.closed)tab.location.href=url;}
    }catch(cause){tab.close();toast.error(getApiErrorMessage(cause,"Không mở được chứng cứ."));}
  }
  return <div className="space-y-4">
    <AttentionQueue open={open}/>
    <PolicyNotice tone="neutral" title="Phạm vi xử lý khiếu nại" summary="Tiếp nhận hồ sơ, trao đổi với hai bên và ghi kết luận hỗ trợ." text="Tiếp nhận hồ sơ, trao đổi với hai bên và ghi kết luận hỗ trợ. Chỉ trao quyền chấm dứt sau khi xem đủ căn cứ. Quyết định sử dụng quyền này thuộc bên thắng." />
    <div className="flex flex-wrap gap-3">
      <label>Trạng thái <select aria-label="Trạng thái khiếu nại" value={status} className="rounded border p-2" onChange={e=>{setLoading(true);setStatus(e.target.value);setPage(1);}}><option value="">Tất cả</option><option value="OPEN">Hai bên trao đổi</option><option value="ESCALATED">HomeSpace xử lý</option><option value="RESOLVED">Đã đóng / thống nhất</option></select></label>
      <label>Nhóm <select aria-label="Nhóm khiếu nại" value={category} className="rounded border p-2" onChange={e=>{setLoading(true);setCategory(e.target.value);setPage(1);}}><option value="">Tất cả</option>{Object.entries(complaintCategories).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={overdue} onChange={e=>{setLoading(true);setOverdue(e.target.checked);setPage(1);}}/>Chỉ quá hạn</label><button type="button" className={button} onClick={()=>{setLoading(true);void refresh();}}>Tải lại</button>
    </div>
    {error&&<p role="alert" className="text-red-700">{error}</p>}
    {loading?<p>Đang tải khiếu nại…</p>:<div className="overflow-x-auto rounded-xl border"><table className="w-full text-left text-sm"><thead><tr><th className="p-3">Mở lúc / hạn</th><th className="p-3">Nhóm và nội dung</th><th className="p-3">Tiến trình</th><th className="p-3">Thao tác</th></tr></thead><tbody>{rows.map(c=><tr key={c.id} className="border-t"><td className="p-3">{date(c.openedAt)}<p className={c.overdue?"text-amber-800":"text-muted-foreground"}>{date(c.respondBy)}{c.overdue?" · Quá hạn":""}</p></td><td className="max-w-sm p-3"><strong>{complaintCategories[c.category]}</strong><p>{c.reason}</p></td><td className="p-3">{complaintStages[c.stage]??c.stage}<p className="text-xs text-muted-foreground">Kết luận {c.adminReviewCount??0}/{c.adminReviewLimit??2}</p><p className="text-xs">{c.assignedTo===profile?.id?"Bạn đang xử lý":c.assignedTo?"Đã có người tiếp nhận":""}</p></td><td className="p-3"><button type="button" className={button} onClick={()=>void open(c.id)}>Xem khiếu nại</button></td></tr>)}{rows.length===0&&<tr><td colSpan={4} className="p-4">Chưa có hồ sơ khớp bộ lọc.</td></tr>}</tbody></table></div>}
    <div className="flex justify-between"><button type="button" className={button} disabled={page===1||loading} onClick={()=>{setLoading(true);setPage(v=>v-1);}}>Trước</button><span>Trang {page}</span><button type="button" className={button} disabled={!hasMore||loading} onClick={()=>{setLoading(true);setPage(v=>v+1);}}>Tiếp</button></div>
    <dialog ref={dialog} aria-labelledby="complaint-admin-title" className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-3xl overflow-y-auto rounded-2xl border bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/50" onCancel={e=>{e.preventDefault();detailScope.current++;setCurrent(null);}}>
    {current&&<section aria-label="Chi tiết khiếu nại" className="space-y-4 p-5">
      <div className="flex justify-between gap-3"><h2 id="complaint-admin-title" className="font-bold">{complaintCategories[current.category]} · {complaintStages[current.stage]??current.stage}</h2><button type="button" className={button} onClick={()=>{detailScope.current++;setCurrent(null);}}>Đóng</button></div>
      <p className="text-sm text-muted-foreground">Admin đã kết luận {current.adminReviewCount??0}/{current.adminReviewLimit??2} lần.</p>
      {[current.tenantId,current.landlordId].includes(profile?.id??"")&&<p role="status" className="rounded-lg border p-3 text-sm">Bạn là một bên của hợp đồng này nên chỉ được xem, không được tự xử lý khiếu nại.</p>}
      {current.paymentId&&<div className="text-sm"><p className="break-all">Khoản thanh toán liên quan {current.paymentId}</p>
        <p>Khi hồ sơ đang mở, khoản này tạm dừng xác nhận, tính phí trễ và chuyển nợ. Sau khi Admin phân xử, bên nhận cần tự xác nhận hoặc từ chối lần báo trả còn chờ.</p></div>}
      {current.finalClosed&&<PolicyNotice tone="neutral" title="Hồ sơ đã đóng" summary={current.outcome==="LANDLORD_FAVORED"?"Chủ nhà đã được trao quyền lựa chọn.":current.outcome==="TENANT_FAVORED"?"Người thuê đã được trao quyền lựa chọn.":"Đã kết luận lần 2 và đóng hồ sơ."} text={current.outcome==="LANDLORD_FAVORED"||current.outcome==="TENANT_FAVORED"?"Bên thắng có 7 ngày kể từ kết luận để lựa chọn. Nếu hết hạn mà chưa chọn, hợp đồng tiếp tục theo thời hạn hiện tại.":"Hồ sơ chỉ còn để xem lịch sử."} />}
      {current.status==="OPEN"&&(current.adminReviewCount??0)===1&&<PolicyNotice tone="neutral" title="Đã kết luận lần 1" summary="Đã kết luận lần 1. Hai bên tiếp tục trao đổi." text="Đã kết luận lần 1. Hai bên tiếp tục trao đổi; admin chỉ xử lý lần 2 khi một bên chuyển lại hồ sơ." />}
      <p>{current.reason}</p><p className="text-xs text-muted-foreground">Hồ sơ thuê: {current.rentalRequestId}{current.contractId?" · Hợp đồng: "+current.contractId:""}</p>
      {current.decision&&<div className="rounded border bg-blue-50 p-3 text-sm text-blue-950"><strong>Kết luận HomeSpace · Lần {current.adminReviewCount??1}</strong><p>{current.decision}</p><p>Đã có kết luận chưa đồng nghĩa đã nhận tiền.</p></div>}
      <div className="flex flex-wrap gap-2">{canStorage&&current.evidenceIds.map((id,i)=><button type="button" key={id} className={button} onClick={()=>void proof(id)}>Xem chứng cứ {i+1}</button>)}</div>
      {current.status==="RESOLVED"&&current.closingReason&&<p>Lý do đóng / thống nhất: {current.closingReason}</p>}
      <ComplaintHistory complaint={current} onProof={(id,document)=>void proof(id,document)} canOpen={document=>document?.purpose==="SIGNED_FINAL"?canContract:canStorage}/>
      {canResolve&&current.allowedActions.length>0&&<div className="space-y-3">
        <textarea aria-label="Căn cứ xử lý khiếu nại" value={reason} maxLength={500} onChange={e=>setReason(e.target.value)} placeholder="Nội dung trao đổi / yêu cầu bổ sung / kết luận (10–500 ký tự)" className="min-h-24 w-full rounded-lg border p-3"/>
        {current.allowedActions.includes("CLAIM")&&<button type="button" className={button} disabled={busy||!valid} onClick={()=>void act("CLAIM")}>{current.assignedTo&&current.assignedTo!==profile?.id?"Chuyển xử lý về tôi":"Tiếp nhận khiếu nại"}</button>}
        {current.allowedActions.includes("REQUEST_INFO")&&<div className="flex gap-2"><select aria-label="Bên cần bổ sung" value={requestedFrom} onChange={e=>setRequestedFrom(e.target.value)} className="rounded border p-2"><option value="TENANT">Người thuê</option><option value="LANDLORD">Chủ nhà</option></select><button type="button" className={button} disabled={busy||!valid} onClick={()=>void act("REQUEST_INFO")}>Yêu cầu bổ sung</button></div>}
        {current.allowedActions.includes("COMMENT")&&<button type="button" className={button} disabled={busy||!valid} onClick={()=>void act("COMMENT")}>Gửi trao đổi</button>}
        {current.allowedActions.includes("DECIDE")&&<div className="space-y-2">
          <label className="block text-sm font-medium">Hình thức kết luận
            <select className="mt-2 block w-full rounded-lg border bg-card p-2" disabled={busy} value={outcome} onChange={e=>setOutcome(e.target.value as typeof outcome)}>
              <option value="RECORD_FINDING">Ghi nhận kết luận hỗ trợ</option>
              {current.contractId&&<><option value="LANDLORD_FAVORED">Chủ nhà thắng · trao quyền chấm dứt</option>
              <option value="TENANT_FAVORED">Người thuê thắng · trao quyền chấm dứt</option></>}
            </select>
          </label>
          {outcome!=="RECORD_FINDING"?<p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950">Chỉ dành cho hợp đồng đang hiệu lực. Hồ sơ sẽ đóng ngay. Bên thắng có thể tiếp tục thuê hoặc chấm dứt cả hợp đồng thuê và hợp đồng cọc. Khi chấm dứt, {outcome==="LANDLORD_FAVORED"?"chủ nhà giữ phần cọc còn lại.":"chủ nhà phải hoàn phần cọc còn lại cho người thuê."}</p>:<p className="text-xs text-muted-foreground">{(current.adminReviewCount??0)===0?"Kết luận lần 1 để hai bên tiếp tục trao đổi. Hai bên có thể tự đóng hoặc yêu cầu xem xét lần 2.":"Kết luận lần 2 sẽ đóng hồ sơ và kết thúc hỗ trợ trên hồ sơ này."} Không sửa hợp đồng, quyết toán hoặc ghi nhận tiền.</p>}<button type="button" className={button} disabled={busy||!valid} onClick={()=>void act("DECIDE")}>{outcome!=="RECORD_FINDING"?"Xác nhận và đóng hồ sơ":(current.adminReviewCount??0)===0?"Gửi kết luận lần 1":"Kết luận lần 2 và đóng hồ sơ"}</button></div>}
      </div>}
    </section>}</dialog>
  </div>;
}
