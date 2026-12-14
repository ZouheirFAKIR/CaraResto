export async function api(path, method='GET', body) {
 const token=localStorage.getItem('token')||sessionStorage.getItem('token');
 const response=await fetch((import.meta.env.VITE_API_URL||'http://localhost:5000/api')+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const data=await response.json(); if(!response.ok) throw new Error(data.message||'Erreur serveur'); return data;
}
