let flashcards = [];
let flashIndex = 0;
let isFlipped = false;
let questions = [];
let currentQuestion = 0;
let answers = {};
let identification = [];
let identifyIndex = 0;
let identifyChecked = false;

const $ = (id) => document.getElementById(id);

function showView(name) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.querySelectorAll(".nav-link").forEach(b => b.classList.toggle("active", b.dataset.view === name));
  $(`${name}-view`).classList.add("active");
  const titles = {dashboard:"Dashboard",flashcards:"Flashcards",quiz:"Practice quiz",identify:"Identification",progress:"My progress"};
  $("page-title").textContent = titles[name];
  if (name === "progress" || name === "dashboard") loadProgress();
  if (name === "quiz" && !questions.length) loadQuiz();
  if (name === "identify" && !identification.length) loadIdentification();
}
document.querySelectorAll("[data-view]").forEach(b => b.addEventListener("click", () => showView(b.dataset.view)));
document.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => showView(b.dataset.go)));
$("date-label").textContent = new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"}).toUpperCase();

async function loadFlashcards() {
  try {
    const res = await fetch("/api/flashcards");
    flashcards = await res.json();
    $("card-count").textContent = flashcards.length;
    renderFlashcard();
  } catch { $("flash-front").textContent = "Could not load flashcards. Please refresh."; }
}
function renderFlashcard() {
  if (!flashcards.length) return;
  const card = flashcards[flashIndex];
  $("flash-front").textContent = isFlipped ? card.back : card.front;
  $("flash-side-label").textContent = isFlipped ? "ANSWER" : "QUESTION";
  $("flash-hint").textContent = isFlipped ? "Click to see the question" : "Click to reveal the answer";
  $("flash-category").textContent = card.category;
  $("flash-counter").textContent = `Card ${flashIndex+1} of ${flashcards.length}`;
  $("flash-progress").style.width = `${(flashIndex+1)/flashcards.length*100}%`;
  $("flashcard").classList.toggle("flipped",isFlipped);
}
$("flashcard").addEventListener("click",()=>{isFlipped=!isFlipped;renderFlashcard();});
$("next-card").addEventListener("click",()=>{flashIndex=(flashIndex+1)%flashcards.length;isFlipped=false;renderFlashcard();});
$("previous-card").addEventListener("click",()=>{flashIndex=(flashIndex-1+flashcards.length)%flashcards.length;isFlipped=false;renderFlashcard();});

async function loadQuiz() {
  const container=$("quiz-container");
  container.innerHTML='<div class="loading">Loading questions…</div>';
  try {
    const res=await fetch("/api/questions");
    questions=await res.json();
    currentQuestion=0;answers={};
    renderQuestion();
  } catch {container.textContent="Could not load quiz questions. Please refresh.";}
}
function renderQuestion() {
  const q=questions[currentQuestion];
  if(!q)return;
  $("quiz-container").innerHTML=`
    <div class="quiz-top"><span>QUESTION ${currentQuestion+1} OF ${questions.length}</span><span>${Object.keys(answers).length} answered</span></div>
    <h3>${escapeHtml(q.question)}</h3>
    <div class="option-list">${q.options.map((o,i)=>`<button class="option ${answers[currentQuestion]===i?'selected':''}" data-option="${i}">${String.fromCharCode(65+i)}. &nbsp; ${escapeHtml(o)}</button>`).join("")}</div>
    <div class="quiz-bottom"><button class="button button-outline" id="quiz-back" ${currentQuestion===0?'disabled':''}>← Back</button><button class="button button-primary" id="quiz-next">${currentQuestion===questions.length-1?'Submit quiz':'Next question →'}</button></div>`;
  document.querySelectorAll("[data-option]").forEach(b=>b.addEventListener("click",()=>{
    answers[currentQuestion]=Number(b.dataset.option);renderQuestion();
  }));
  $("quiz-back").addEventListener("click",()=>{currentQuestion--;renderQuestion();});
  $("quiz-next").addEventListener("click",()=>{
    if(answers[currentQuestion]===undefined){alert("Please choose an answer before continuing.");return;}
    if(currentQuestion<questions.length-1){currentQuestion++;renderQuestion();}
    else submitQuiz();
  });
}
async function submitQuiz() {
  try {
    const res=await fetch("/api/submit-quiz",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({answers})});
    const result=await res.json();
    const percent=Math.round(result.score/result.total*100);
    $("quiz-container").innerHTML=`
      <p class="eyebrow" style="text-align:center">QUIZ COMPLETED</p>
      <div class="result-title">Well done on completing your quiz!</div>
      <div class="result-score">${result.score}/${result.total}</div>
      <p class="muted" style="text-align:center">${percent}% correct</p>
      <div>${result.feedback.map((f,i)=>`<div class="feedback ${f.is_correct?'good':'bad'}"><strong>${i+1}. ${f.is_correct?'Correct':'Not quite'}</strong><br>${escapeHtml(f.explanation)}${!f.is_correct?`<br>Correct answer: ${escapeHtml(questions[i].options[f.correct])}`:""}</div>`).join("")}</div>
      <div class="result-actions"><button class="button button-primary" id="retry-quiz">Try again</button></div>`;
    $("retry-quiz").addEventListener("click",loadQuiz);
    loadProgress();
  } catch {alert("There was a problem submitting your quiz. Please try again.");}
}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

async function loadProgress() {
  try {
    const res=await fetch("/api/progress");const p=await res.json();
    $("attempt-count").textContent=p.attempts;$("average-score").textContent=p.average+"%";
    $("progress-attempts").textContent=p.attempts;$("progress-average").textContent=p.average+"%";$("progress-best").textContent=p.best+"%";
    const history=$("attempt-history");
    history.innerHTML=p.recent.length?p.recent.map(a=>`<div class="history-row"><span>${new Date(a.created_at+"Z").toLocaleString()}</span><strong>${a.score}/${a.total} · ${Math.round(a.score/a.total*100)}%</strong></div>`).join(""):'<p class="muted">No quiz attempts yet. Complete a quiz to see your results here.</p>';
  } catch {}
}
async function loadIdentification() {
  try {const res=await fetch("/api/identification");identification=await res.json();renderIdentification();}
  catch {$("identify-prompt").textContent="Could not load practice prompts.";}
}
function renderIdentification() {
  const item=identification[identifyIndex];
  $("identify-number").textContent=`${String(identifyIndex+1).padStart(2,"0")} / ${String(identification.length).padStart(2,"0")}`;
  $("identify-prompt").textContent=item.prompt;$("identify-answer").value="";
  $("identify-hint").textContent=item.hint;$("identify-hint").classList.add("hidden");
  $("identify-feedback").classList.add("hidden");$("next-identify").classList.add("hidden");
  $("identify-form").classList.remove("hidden");identifyChecked=false;
}
$("show-hint").addEventListener("click",()=>$("identify-hint").classList.remove("hidden"));
$("identify-form").addEventListener("submit",e=>{
  e.preventDefault();if(identifyChecked)return;
  const answer=$("identify-answer").value.trim().toLowerCase();
  const correct=identification[identifyIndex].answer.toLowerCase();
  const feedback=$("identify-feedback");
  feedback.textContent=answer===correct?"Correct! Well done.":"Not quite. The correct answer is "+identification[identifyIndex].answer+".";
  feedback.className="feedback "+(answer===correct?"good":"bad");
  identifyChecked=true;$("identify-form").classList.add("hidden");$("next-identify").classList.remove("hidden");
});
$("next-identify").addEventListener("click",()=>{identifyIndex=(identifyIndex+1)%identification.length;renderIdentification();});

loadFlashcards();
loadProgress();
