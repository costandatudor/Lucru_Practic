const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

function resize(){
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
resize();
window.addEventListener("resize", resize);

let keys = {};
document.addEventListener("keydown", e=>{
    keys[e.key]=true;
    if(e.key==="p") game.togglePause();
});
document.addEventListener("keyup", e=> keys[e.key]=false);

class Entity{
    constructor(x,y,size){
        this.x=x;
        this.y=y;
        this.size=size;
    }

    distance(other){
        return Math.hypot(this.x-other.x,this.y-other.y);
    }

    collides(other){
        return this.distance(other) < this.size/2 + other.size/2;
    }
}

class Player extends Entity{
    constructor(){
        super(canvas.width/2, canvas.height/2, 40);
        this.speed=4;
        this.hp=100;
        this.mana=100;
    }

    update(){
        if(keys["w"]||keys["ArrowUp"]) this.y-=this.speed;
        if(keys["s"]||keys["ArrowDown"]) this.y+=this.speed;
        if(keys["a"]||keys["ArrowLeft"]) this.x-=this.speed;
        if(keys["d"]||keys["ArrowRight"]) this.x+=this.speed;
    }

    draw(){
        ctx.save();
        ctx.translate(this.x,this.y);
        ctx.fillStyle="#c2b280";
        ctx.beginPath();
        ctx.arc(0,0,this.size/2,0,Math.PI*2);
        ctx.fill();
        ctx.restore();
    }
}

class Enemy extends Entity{
    constructor(level){
        super(Math.random()*canvas.width, -40, 30);
        this.speed=2+level*0.3;
    }

    update(player){
        let angle=Math.atan2(player.y-this.y, player.x-this.x);
        this.x+=Math.cos(angle)*this.speed;
        this.y+=Math.sin(angle)*this.speed;
    }

    draw(){
        ctx.fillStyle="green";
        ctx.beginPath();
        ctx.arc(this.x,this.y,this.size/2,0,Math.PI*2);
        ctx.fill();
    }
}

class Dragon extends Enemy{
    constructor(level){
        super(level);
        this.size=80;
        this.speed=1+level*0.2;
    }

    draw(){
        ctx.fillStyle="darkred";
        ctx.fillRect(this.x,this.y,this.size,this.size);
    }
}

class Projectile extends Entity{
    constructor(x,y,angle){
        super(x,y,10);
        this.speed=8;
        this.angle=angle;
    }

    update(){
        this.x+=Math.cos(this.angle)*this.speed;
        this.y+=Math.sin(this.angle)*this.speed;
    }

    draw(){
        ctx.save();
        ctx.translate(this.x,this.y);
        ctx.rotate(this.angle);
        ctx.fillStyle="orange";
        ctx.fillRect(-5,-5,10,10);
        ctx.restore();
    }
}

class GameManager{
    constructor(){
        this.player=new Player();
        this.enemies=[];
        this.projectiles=[];
        this.score=0;
        this.level=1;
        this.time=0;
        this.paused=false;
        this.state="MENU";

        setInterval(()=>this.spawnEnemy(),2000);
        setInterval(()=>this.spawnBoss(),20000);
        setInterval(()=>this.time++,1000);
    }

    spawnEnemy(){
        if(this.state==="PLAYING")
            this.enemies.push(new Enemy(this.level));
    }

    spawnBoss(){
        if(this.state==="PLAYING")
            this.enemies.push(new Dragon(this.level));
    }

    togglePause(){
        if(this.state==="PLAYING") this.paused=!this.paused;
    }

    update(){
        if(this.paused||this.state!=="PLAYING") return;

        this.player.update();

        this.enemies.forEach(e=>e.update(this.player));
        this.projectiles.forEach(p=>p.update());

        this.enemies.forEach((enemy,ei)=>{
            if(this.player.collides(enemy)){
                this.player.hp-=10;
                document.body.classList.add("flash");
                setTimeout(()=>document.body.classList.remove("flash"),150);
                this.enemies.splice(ei,1);
            }

            this.projectiles.forEach((proj,pi)=>{
                if(enemy.collides(proj)){
                    this.score+=10;
                    this.enemies.splice(ei,1);
                    this.projectiles.splice(pi,1);
                }
            });
        });

        if(this.score>this.level*200){
            this.level++;
        }

        if(this.player.hp<=0){
            this.state="GAMEOVER";
            localStorage.setItem("medievalHighscore",this.score);
            alert("GAME OVER");
            location.reload();
        }

        document.getElementById("score").textContent="Score: "+this.score;
        document.getElementById("level").textContent="Level: "+this.level;
        document.getElementById("timer").textContent="Time: "+this.time;
        document.getElementById("hpBar").style.width=this.player.hp+"%";
    }

    draw(){
        ctx.clearRect(0,0,canvas.width,canvas.height);

        let gradient=ctx.createLinearGradient(0,0,0,canvas.height);
        gradient.addColorStop(0,"#1a1a1a");
        gradient.addColorStop(1,"#000");
        ctx.fillStyle=gradient;
        ctx.fillRect(0,0,canvas.width,canvas.height);

        this.player.draw();
        this.enemies.forEach(e=>e.draw());
        this.projectiles.forEach(p=>p.draw());
    }
}

const game=new GameManager();

canvas.addEventListener("click",(e)=>{
    if(game.state!=="PLAYING") return;
    let angle=Math.atan2(
        e.clientY-game.player.y,
        e.clientX-game.player.x
    );
    game.projectiles.push(new Projectile(game.player.x,game.player.y,angle));
});

document.getElementById("startBtn").onclick=()=>{
    game.state="PLAYING";
    document.getElementById("menu").style.display="none";
};

document.getElementById("restartBtn").onclick=()=>{
    location.reload();
};

document.getElementById("modeBtn").onclick=()=>{
    document.body.classList.toggle("mystic");
};

let last=0;
function animate(timestamp){
    let delta=timestamp-last;
    document.getElementById("fps").textContent="FPS: "+Math.floor(1000/delta);
    last=timestamp;

    game.update();
    game.draw();
    requestAnimationFrame(animate);
}
requestAnimationFrame(animate);