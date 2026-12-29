
function toggleMenu(){
 const nav=document.getElementById("navLinks");
 if(nav) nav.classList.toggle("open");
}
document.addEventListener("DOMContentLoaded",()=>{
 const current=location.pathname.split("/").pop()||"index.html";
 document.querySelectorAll(".nav-links a").forEach(link=>{
  if(link.getAttribute("href")===current) link.classList.add("active");
  link.addEventListener("click",()=>{
   const nav=document.getElementById("navLinks");
   if(nav) nav.classList.remove("open");
  });
 });
 const year=document.getElementById("year");
 if(year) year.textContent=new Date().getFullYear();
});
