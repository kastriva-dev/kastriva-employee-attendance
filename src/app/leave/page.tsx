"use client";
import {useCallback,useEffect,useState} from "react";
import Link from "next/link";

type User={employee_id:string;nik:string;nama:string;jabatan:string;role:string;status:string};
type Leave={request_id:string;employee_id:string;nik:string;nama:string;jenis:string;tanggal_mulai:string;tanggal_selesai:string;alasan:string;status:string;catatan_admin:string;created_at:string|Date;reviewed_at:string|Date;reviewed_by:string};
async function api(action:string,payload:Record<string,unknown>={}) {
 const response=await fetch("/api/gas",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,payload}),cache:"no-store"});
 const result=await response.json();if(!response.ok||!result.ok)throw new Error(result.error||"Permintaan gagal.");return result.data;
}
function statusClass(status:string){return status==="APPROVED"?"status-active":status==="REJECTED"?"status-inactive":"leave-pending";}
function formatTanggalIndonesia(value:string|Date|undefined){
 if(!value)return "—";
 const raw=String(value).trim();
 let date:Date;
 const dateOnly=raw.match(/^(\\d{4})-(\\d{2})-(\\d{2})$/);
 if(dateOnly) date=new Date(Number(dateOnly[1]),Number(dateOnly[2])-1,Number(dateOnly[3]),12,0,0);
 else date=new Date(raw);
 if(Number.isNaN(date.getTime()))return raw;
 return new Intl.DateTimeFormat("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:dateOnly?undefined:"Asia/Jakarta"}).format(date);
}
export default function LeavePage(){
 const [user,setUser]=useState<User|null>(null);
 const [rows,setRows]=useState<Leave[]>([]);
 const [jenis,setJenis]=useState("IZIN");
 const [start,setStart]=useState("");
 const [end,setEnd]=useState("");
 const [alasan,setAlasan]=useState("");
 const [from,setFrom]=useState("");
 const [to,setTo]=useState("");
 const [status,setStatus]=useState("");
 const [busy,setBusy]=useState(true);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [notes,setNotes]=useState<Record<string,string>>({});
 const admin=user?.role==="admin";
 const load=useCallback(async()=>{
  setBusy(true);setError("");
  try{const d=await api("leaves.list",{from,to,status,limit:100,offset:0});setRows(d.records||[]);}
  catch(e){setError(e instanceof Error?e.message:"Gagal memuat pengajuan.");}
  finally{setBusy(false);}
 },[from,to,status]);
 useEffect(()=>{api("auth.me").then(async d=>{setUser(d.user);}).catch(()=>{window.location.href="/";});},[]);
 useEffect(()=>{if(!user)return;const timer=window.setTimeout(()=>{void load();},0);return ()=>window.clearTimeout(timer);},[user,load]);
 async function submit(e:React.FormEvent){
  e.preventDefault();setBusy(true);setError("");setNotice("");
  try{await api("leaves.create",{jenis,tanggal_mulai:start,tanggal_selesai:end,alasan});setStart("");setEnd("");setAlasan("");await load();setNotice("Pengajuan berhasil dikirim dan menunggu persetujuan administrator.");}
  catch(e){setError(e instanceof Error?e.message:"Pengajuan gagal.");}
  finally{setBusy(false);}
 }
 async function review(id:string,decision:"APPROVED"|"REJECTED"){
  setBusy(true);setError("");setNotice("");
  try{await api("leaves.review",{request_id:id,status:decision,catatan_admin:notes[id]||""});await load();setNotice("Status pengajuan berhasil diperbarui.");}
  catch(e){setError(e instanceof Error?e.message:"Gagal memproses pengajuan.");}
  finally{setBusy(false);}
 }
 if(!user)return <main className="auth-shell"><div className="auth-card">Memeriksa sesi...</div></main>;
 return <main className="workspace">
  <aside className="workspace-side">
   <div className="auth-brand"><img src="/kastriva-employee-attendance-mark.svg" alt="Kastriva"/><span><strong>KASTRIVA</strong><small>SISTEM KEPEGAWAIAN</small></span></div>
   <div className="side-caption">RUANG KERJA</div>
   <Link className="side-link" href="/"><span className="nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="1.5"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/></svg></span><span className="nav-label">Dashboard</span></Link><Link className="side-link" href="/attendance"><span className="nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/><path d="m16.5 5.5 1.5-1.5"/></svg></span><span className="nav-label">Absensi GPS</span></Link><Link className="side-link" href="/attendance/history"><span className="nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h6M9 18h3"/></svg></span><span className="nav-label">Riwayat</span></Link><Link className="side-link active" aria-current="page" href="/leave"><span className="nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18m-13 5 2.5 2.5L16 14"/></svg></span><span className="nav-label">Izin & Cuti</span></Link>
   <div className="side-user"><i>{user.nama.slice(0,1).toUpperCase()}</i><span><b>{user.nama}</b><small>{admin?"Administrator":"Karyawan"}</small></span></div>
  </aside>
  <section className="workspace-main">
   <header className="workspace-header"><div><small>RUANG KERJA / PENGAJUAN</small><h1>Izin & Cuti</h1></div><Link className="logout" href="/">Kembali ↗</Link></header>
   <div className="workspace-content">
    <section className="employee-section">
     <div className="section-heading"><div><small>{admin?"PENGELOLAAN PENGAJUAN":"PENGAJUAN KARYAWAN"}</small><h2>{admin?"Pengajuan seluruh karyawan":"Ajukan izin atau cuti"}</h2><p>{admin?"Tinjau dan putuskan permohonan yang masuk.":"Pengajuan tersimpan di sistem dan menunggu keputusan administrator."}</p></div></div>
     <form className="leave-form" onSubmit={submit}>
      <label>Jenis pengajuan<select value={jenis} onChange={e=>setJenis(e.target.value)}><option value="IZIN">Izin</option><option value="CUTI">Cuti</option><option value="SAKIT">Sakit</option></select></label>
      <label>Tanggal mulai<input type="date" value={start} onChange={e=>setStart(e.target.value)} required/></label>
      <label>Tanggal selesai<input type="date" min={start||undefined} value={end} onChange={e=>setEnd(e.target.value)} required/></label>
      <label className="leave-reason">Alasan<textarea value={alasan} onChange={e=>setAlasan(e.target.value)} maxLength={500} rows={3} placeholder="Tuliskan alasan pengajuan..." required/></label>
      <button disabled={busy||!start||!end||!alasan.trim()}>Kirim pengajuan</button>
     </form>
    </section>
    <section className="employee-section">
     <div className="section-heading"><div><small>GOOGLE SHEETS · DATA TERKINI</small><h2>{admin?"Daftar pengajuan":"Pengajuan saya"}</h2><p>{rows.length} catatan ditampilkan</p></div><button className="refresh" onClick={load} disabled={busy}>Muat ulang ↻</button></div>
     <form className="employee-form leave-filter" onSubmit={e=>{e.preventDefault();load();}}>
      <label>Dari tanggal<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label>
      <label>Sampai tanggal<input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label>
      <label>Status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="">Semua status</option><option value="PENDING">Menunggu</option><option value="APPROVED">Disetujui</option><option value="REJECTED">Ditolak</option></select></label>
      <button disabled={busy}>Terapkan filter</button>
     </form>
     {error&&<p className="auth-error">{error}</p>}{notice&&<p className="success-note">{notice}</p>}
     <div className="leave-list">
      {rows.map(r=><article className="leave-item" key={r.request_id}>
       <div className="leave-item-head"><div><b>{r.jenis} · {r.nama}</b><small>{r.nik} · {r.request_id}</small></div><span className={statusClass(r.status)}>{r.status==="PENDING"?"MENUNGGU":r.status==="APPROVED"?"DISETUJUI":"DITOLAK"}</span></div>
       <div className="leave-dates">{formatTanggalIndonesia(r.tanggal_mulai)}{r.tanggal_selesai!==r.tanggal_mulai?" — "+formatTanggalIndonesia(r.tanggal_selesai):""}</div>
       <p>{r.alasan}</p>
       {r.catatan_admin&&<div className="leave-admin-note">Catatan administrator: {r.catatan_admin}</div>}
       {admin&&r.status==="PENDING"&&<div className="leave-review"><input value={notes[r.request_id]||""} onChange={e=>setNotes({...notes,[r.request_id]:e.target.value})} maxLength={300} placeholder="Catatan administrator (opsional)"/><button disabled={busy} onClick={()=>review(r.request_id,"APPROVED")}>Setujui</button><button className="reject" disabled={busy} onClick={()=>review(r.request_id,"REJECTED")}>Tolak</button></div>}
      </article>)}
      {!busy&&!rows.length&&<p className="live-empty">Belum ada pengajuan untuk filter ini.</p>}
      {busy&&!rows.length&&<p className="live-empty">Memuat data pengajuan...</p>}
     </div>
    </section>
    <footer className="workspace-footer">© 2026 Kastriva. Hak cipta dilindungi.<span>Employee Attendance · v0.4.0</span></footer>
   </div>
  </section>
 </main>;
}
