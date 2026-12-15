/**
 * Static EVOCORE demo content used by the pages. Rewards, answer keys and all XP rules live in the
 * database (server/seedData.js) and reach the UI through the API.
 */
export const questData = [
  { id:"js", icon:"🎯", title:"Solve 3 JavaScript problems", subtitle:"Complete three coding problems", type:"quiz", progress:"1 / 3", color:"purple",
    quiz:[
      {q:"Which keyword declares a block-scoped variable in JavaScript?", options:["var","let","define","constant"]},
      {q:"What does === compare?", options:["Only value","Value and type","Only type","Object keys"]},
      {q:"Which method adds an item to the end of an array?", options:["push()","pop()","shift()","join()"]}
    ]},
  { id:"book", icon:"📖", title:"Read 1 chapter of a technical book", subtitle:"Learn something useful today", type:"quiz", progress:"0 / 1",
    quiz:[
      {q:"What is the main purpose of version control?", options:["Store passwords","Track changes to code","Increase RAM","Design logos"]},
      {q:"Which file commonly documents a project?", options:["README.md","secret.key","memory.bin","screen.png"]}
    ]},
  { id:"code", icon:"🧑🏼‍💻", title:"solve a coding question", subtitle:"get better at coding", type:"coding", progress:"0 / 1"},
  { id:"video", icon:"▶️", title:"Watch a tutorial and take notes", subtitle:"Turn content into notes", type:"quiz", progress:"1 / 1",
    quiz:[{q:"Good study notes should primarily capture:", options:["Every word","Key ideas and examples","Only screenshots","Random facts"]}]},
  { id:"html", icon:"🟩", title:"Solve 5 HTML/CSS challenges", subtitle:"Practice frontend fundamentals", type:"quiz", progress:"2 / 5",
    quiz:[
      {q:"Which HTML element creates a hyperlink?", options:["<link>","<a>","<href>","<url>"]},
      {q:"Which CSS property changes text color?", options:["font-style","text-color","color","foreground"]},
      {q:"Flexbox is mainly used for:", options:["Layout","Database storage","Video editing","Encryption"]}
    ]}
];

export const universities = ["Chitkara University","IIT Bombay","IIT Delhi","NIT Kurukshetra","SRM University","VIT University","Manipal University","Amity University","Delhi Technological University","Sharda University"];
export const branches = ["Computer Science / IT","Electronics & Communication","Mechanical Engineering","Electrical Engineering","Civil Engineering","Artificial Intelligence / ML","Information Technology","Biomedical Engineering"];
export const specializations = ["Artificial Intelligence","Machine Learning","Data Science","Cyber Security","Cloud Computing","Full Stack Development","DevOps","IoT","Robotics","Software Engineering"];
export const medicalCourses = ["MBBS","BDS","B.Sc Nursing","B.Pharm","D.Pharm","BAMS","BHMS","BUMS","Allied Health Sciences","Physiotherapy"];

export const starterProjects = [
  { id: "portfolio", title: "Personal Portfolio", description: "Build a home for your work and skills.", track: "Frontend · React", progress: 72 },
  { id: "campus", title: "Campus Event App", description: "Help students find and join campus events.", track: "Full Stack", progress: 38 },
  { id: "study", title: "AI Study Buddy", description: "Create a helper for planning study sessions.", track: "Python · AI", progress: 18 },
];

export const studyYears = ["1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year", "Intern / Graduate"];
