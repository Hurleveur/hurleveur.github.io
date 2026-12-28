var borg;
var luck;
var dragon;
var slime = new Audio('song/slime.mp3');
var	arg = new Audio('song/arg.mp3');
var	portal = new Audio('song/portal.mp3');
var explosion = new Audio('song/explosion.mp3');
var laser = new Audio('song/laser.mp3');
var replication;
var replicator;
var waves;
var pauseNumber = 30;
var score = 0;
/* -------------------------------- Définition du highscore -------------------------------- */
function getCookie(cname) {
	var name = cname + "=";
	var ca = document.cookie.split(';');
	for(var i = 0; i < ca.length; i++) {
		var c = ca[i];
		while (c.charAt(0) == ' ') {
			c = c.substring(1);
		}
		if (c.indexOf(name) == 0) {
			return c.substring(name.length, c.length);
		}
	}
	return "";
}
var highscore = getCookie("highscore");
if (highscore == "") highscore = 0;
/* -------------------------------- Fin définition du highscore -------------------------------- */
var objects = [];
var pauseActive = false;
var end = false;
var win = false;
var img;
var img2;
var img3;
var img4;
var img5;
var img6;
var img7;
var img8;
var img9;
var img10;
var img11;
var img12;
var img14;
var img15;
var img16;
var img17;
var img18;
var img19;
var img20;
var img21;
var img22;
var img23;
var img24;
var img25;
var hard;
var muting;
var unmuting;
var nuclear;
var bg;
var star;
var cheat = true;
var first = true;
var stop = true;
var black = true;
var life = 1;
var teleport = 3;
var once = true;
var one = true;
var multiply = false;
var multi = false;
var doit = false;
var doit2 = true;
var txtfinlose;
var txtfinwin;
var txtstart;
var hardcore = false;
var timer;
var extend = false;
var diff = 1;
var multiplyNumber = 0.5;
var vie = 2;
var spawn = true;
var stop = false;
var dragonne = true;
var invulnerab = true;
var earth = screen.width/2;
var guide = false;
var mus;
var irradiation = 0;
var lol;
var rate;
var art = false;
var cooldown = 10;
var mute = false;
var song;
var playlist = [];
var bossColor = "";

function setup() {
 createCanvas(windowWidth, windowHeight);
	background(0);
	noStroke();
	waves = new Waves();
	waves.chrono.start = undefined;
	randomStart();
	star = loadImage("skin/star.jpg");
	hard = loadImage("skin/lava.jpg");
	muting = loadImage("skin/mute.png");
	unmuting = loadImage("skin/unmute.png");
	img2 = loadImage("skin/lecture.png");
	img3 = loadImage("skin/pause.png");
	img9 = loadImage("skin/bomb.png");
	img12 = loadImage("skin/soucoupe.png");
	img15 = loadImage("skin/image.png");
	img16 = loadImage("skin/warn.png");
	img18 = loadImage("skin/red.png");
	img23 = loadImage("skin/score.png");
	nuclear = loadImage("skin/nuclear.png");
	bg = loadImage("skin/earth.png");
	randomLose();
	randomWin();
	objects.push(new Objet("BEBE"));
	objects.push(new Objet("NORMAL"));
	objects.push(new Objet("EXPERT"));
	objects.push(new Objet("HARDCORE"));
	objects.push(new Objet("MUTING"));
	img = loadImage("skin/blackhole.png");
	img4 = loadImage("skin/invincible.png");
	img5 = loadImage("skin/invincibleweak.png");
	img6 = loadImage("skin/replicatorboss.png");
	img7 = loadImage("skin/numberboss.png");
	img8 = loadImage("skin/portal.png");
	img10 = loadImage("skin/transportclone.png");
	img11 = loadImage("skin/cakelie.png");
	img14 = loadImage("skin/slime.png");
	img17 = loadImage("skin/replicatorst.png");
	img19 = loadImage("skin/lose.png");
	img20 = loadImage("skin/win.png");
	img21 = loadImage("skin/clover.png");
	img22 = loadImage("skin/dragon.png");
	img24 = loadImage("skin/guide.png");
	img25 = loadImage("skin/closeguide.png");
	rate = loadImage("skin/rate.png");
	setInterval(function(){
			if(cooldown <=9 && !pauseActive && !guide) {
	if(waves.waveNumber < 5)
		cooldown += (waves.waveNumber/25);
	else
		cooldown += (0.2);
			}
		}, 100)
	lol = random(2,15);
}

function draw() {
	if (!pauseActive)
		tickGame();
	render();
}

function tickGame() {
	waves.tick();
	GameOver();
	for(let i = 0; i < objects.length;){
		objects[i].tick();
		if(!objects[i].alive)
			objects.splice(i, 1);
		else
			i++;
	}
}

function render() {
	if(!first && !song && !mute)
		nextSong();
	// a boss's song stops with it; the slime's pieces, DIVIDE2 and DIVIDE3, are still the boss
	if(bossColor && !objects.some(o => o.color.startsWith(bossColor))) {
		bossColor = "";
		if(song) nextSong();
	}
	// the speaker square covers the effects and the music; the music also waits while the game does
	for(let sound of [slime, arg, portal, explosion, laser, borg, replication, replicator, dragon, luck, song])
		if(sound) sound.muted = mute;
	if(song && !song.ended && song.paused != (pauseActive || first))
		pauseActive || first ? song.pause() : playSong();
	window.onresize = function() {
	clearInterval(timer);
	timer = setTimeout( function() {
		createCanvas(windowWidth, windowHeight);
	}, 500);
	}
	if(!art)
	background(0)
	noTint();
	imageMode(CENTER);
	if(!art)
	image(star, windowWidth/2, windowHeight/2, windowWidth, windowHeight);
	if(first)
		image(bg, earth, windowHeight/2, height/1.5, height/1.5);
	if(!first && earth < windowWidth + height/1.5)
	image(bg, earth += windowWidth/1000, windowHeight/2, height/1.5, height/1.5);
	for(let i = 0; i < objects.length;){
		objects[i].draw();
		if(!objects[i].alive)
			objects.splice(i, 1);
		else
			i++;
	}
	pauseButton();
	warning();
	textSize(windowWidth/70);
	fill(255);
	textAlign(CENTER, TOP);
	textStyle(BOLD);
	noTint();
	image(img23, windowWidth/2, windowHeight/20, height*0.05, height*0.05);
	imageMode(CORNER);
	if(guide)
		image(img24, 0, 0, height*0.1, height*0.1);
	else
		image(img25, 0, 0, height*0.1, height*0.1);
	if(!guide && first)
	image(rate, 0, windowHeight*0.9, height*0.1, height*0.1);
	imageMode(CENTER);
	text(""+Math.round(score), windowWidth/2, windowHeight/20);
	if(hardcore) text("\n X"+2*diff, windowWidth/2, windowHeight/20);
		else text("\n X"+diff, windowWidth/2, windowHeight/20);
	text("\n \n Meilleur score: " +Math.round(highscore), windowWidth/2, windowHeight/20);
	text("Vague: "+waves.waveNumber, windowWidth/5, windowHeight/20);
	text("Suivante: "+(15-floor(waves.chrono.time()/1000))+" s", windowWidth/5*4, windowHeight/20);
	if (end || win)
		text("Cliquez sur le coeur pour recommencer ! \n \n"+(win ? txtfinwin : txtfinlose), windowWidth/2, windowHeight/2);
	if(cheat && !first || guide) {
		noTint()
		image(nuclear, (windowWidth - height*0.1), height*0.9, height*0.1, height*0.1);
	}
	if(first && !pauseActive)
		text("Cliquez sur le carré gris pour le mode hardcore (le fond est de la lave, pas touche !)", windowWidth/2,windowHeight/2*1.5);
		//text("Appuyez sur A pour jouer en mode allongé.", windowWidth/2,windowHeight/2*1.5)
	if(first && !pauseActive && !guide)
		text("Cliquez sur un carré pour choisir la difficulté \n vert = bébé | bleu = normal | rouge = expert \n \n "+txtstart, windowWidth/2, windowHeight/2/1.75);
	if(guide && !pauseActive)
		text("Cliquez sur les pixels pour en savoir plus sur eux", windowWidth/2, windowHeight/2);
if(hardcore)
	text("MODE HARDCORE ACTIF", windowWidth/6, windowHeight/2*1.8)
//	if(extend)
	//	text("MODE ALLONGE ACTIF", windowWidth/6, windowHeight/2*1.8)
	if(pauseActive){
		push();
		rectMode(CORNER)
		fill(125,125,125,100); /* 100 => transparence */
		rect(0,0,windowWidth, windowHeight);
		pop();
		if (!end && !win)
			text("Cliquez, appuyez sur escape, p ou espace pour reprendre, r (ou f5) pour recommencer", windowWidth/2, windowHeight/2);
	}
	fill(200,50,50);
	rect(0, windowHeight/2, 50, cooldown*10);
}

function Timer() {
	this.start = new Date().getTime();
	this.pause = undefined;
	
	this.time = function() {
		if(this.pause == undefined)
			return new Date().getTime() - this.start
		else
			return this.pause;
	}
	
	this.reset = function() {
		this.start = new Date().getTime();
	}
	
	this.stop = function() {
		this.pause = this.time();
	}
	
	this.resume = function() {
		this.start = new Date().getTime() - this.pause;
		this.pause = undefined;
	}
}

function Waves() {
	this.chrono = new Timer();
	this.waveNumber = 0;

	this.tick = function() {
		if (this.chrono.time() > 15000 || objects.length == 0) {
			this.waveNumber++;
			if(this.waveNumber == 1)
			first = false;
		for(let i = 0; i < (9+diff*this.waveNumber/2) && i < 50; i++)
			randomObject();
			this.chrono.reset();
			if(this.waveNumber == 4) {
				borg = new Audio('song/borg.mp3');
				replication = new Audio('song/replication.mp3');
				replicator = new Audio('song/replicator.mp3');
				dragon = new Audio('song/dragon.mp3');
				luck = new Audio('song/luck.mp3')
			}
			if(this.waveNumber == 5 || this.waveNumber == 15 || this.waveNumber == 20 || this.waveNumber == 25 || this.waveNumber == 30 || this.waveNumber == 35)
				randomBoss();
			if(this.waveNumber == 10)
				randomBoss();
			/*CHANSON FINIE ????*/
			if(this.waveNumber == 40) {
				pausefunction();
				win = true;
			}
			if(score > 1000) {
				pausefunction();
				win = true;
			}
		}
	}
}

function GameOver() {
	if(objects.length > 50 && !guide) {
		pausefunction();
		end = true;
		if(multiplyNumber >= 16)
			txtfinlose = "L'arme des anciens aurait été pratique ! Dommage que vous ne l'aviez pas encore... programmée";
	}
	if(irradiation > lol) {
		txtfinlose = "Vous avez été irradié par... trop de bombes nucléaire";
		end = true;
		pausefunction();
	}
}

function hoover() {
	return (abs(mouseX - (width - height*0.1)) < height*0.05 && abs(mouseY - height*0.9) < height*0.05);
}

function warning() {
	var warn = objects.length;
	if(!first && end) {
		noTint();
		imageMode(CENTER);
		image(img19, width/2, height*0.9, height*0.1, height*0.1);
	}
	if(!first && win) {
		noTint();
		imageMode(CENTER);
		image(img20, width/2, height*0.9, height*0.1, height*0.1);
	}
	if(!end && !win) {
		imageMode(CENTER);
		tint(warn*5.1, 0, 0);
		image(img16, width/2, height*0.9, height*0.1, height*0.1);
	}
	if(objects.length > 35 && !guide) {
		rectMode(CORNER);
		fill(255,0,0, 75);
		rect(0,0,width, height);
	}
}

function pauseButton() {
	if(!pauseActive)
		image(img3, windowWidth/15*14, windowHeight/2, windowWidth/15, windowWidth/15)
	else
		image(img2, windowWidth/15*14, windowHeight/2, windowWidth/15, windowWidth/15)
}

function heart(){
	return(abs(mouseX - width/2) < height*0.1 && abs(mouseY - height*0.9) < height*0.1)
}

function hover(){
	return (abs(mouseX - windowWidth/15*14) < windowWidth/30 && abs(mouseY - windowHeight/2) < windowWidth/30);
}

function rating(){
	return(abs(mouseX) < height*0.1 && abs(mouseY - windowHeight*0.9) < height*0.1);
}

function Guide(){
	return (abs (mouseX) < height*0.1 && abs(mouseY) < height*0.1);
}

function pausefunction() {
	if(pauseActive)
		waves.chrono.resume();
	else
		waves.chrono.stop();
	if(score > highscore) {
			var now = new Date();
			now.setTime(now.getTime() + (365*24*60*60*1000));
			var expires = "expires=" + now.toUTCString();
			document.cookie = "highscore=" + score + ";" + expires + ";path=/";
	}
	pauseActive = !pauseActive;
	pauseNumber -= 1;
}

function keyPressed() {
if (keyCode == ESCAPE && !end && !win  && pauseNumber > 0 || keyCode == 80 && !end && !win || keyCode == 32 && !end && !win)
	pausefunction();
if(keyCode == 82 && pauseActive)
	end = true;
if (keyCode == UP_ARROW && cheat && !win && !end && !pauseActive && !first && !guide || keyCode == ENTER && !first && !guide) {
	objects.splice(0);
	explosion.play();
	explosion.volume = 0.25;
	cheat = false;
	stop = true;
	irradiation +=1;
}
}

function Objet(color) {
var size = height*0.1;
	switch(color){
		
		case "BEBE":
		this.score = 0;
		this.taille = size;
		this.x = width/4;
		this.y = height/2;
		this.r = 0;
		this.g = 255;
		this.b = 0;
		break;
		
		case "NORMAL":
		this.score = 0;
		this.taille = size;
		this.x = width/2;
		this.y = height/2;
		this.r = 0;
		this.g = 0;
		this.b = 255;
		break;
		
		case "EXPERT":
		this.score = 0;
		this.taille = size;
		this.x = width/4*3;
		this.y = height/2;
		this.r = 255;
		this.g = 0;
		this.b = 0;
		break;
		
		case "HARDCORE":
		this.score = 0;
		this.taille = size;
		this.x = width/4;
		this.y = height/3*2;
		this.r = 150;
		this.g = 150;
		this.b = 150;
		break;
		
		case "MUTING":
		this.score = 0;
		this.taille = size;
		this.x = width/2;
		this.y = height/3*2;
		this.r = 0;
		this.g = 0;
		this.b = 0;
		this.rgba = 0.5;
		break;
		
		case "RED":
		this.score = 1;
		this.taille = random(size*0.5, size*0.75);
		if(guide)
			this.taille = size*0.5;
		this.x = 0;
		this.y = height*0.1;
		this.r = 255;
		this.g = 0;
		this.b = 0;
		this.rgba = 0.5;
		break;
		
		case "GREEN":
		this.taille = random(size*0.5, size*0.75);
		if(guide)
			this.taille = size*0.5;
		this.x = 0;
		this.y = height*0.15;
		this.score = 2;
		this.yv = 2;
		this.xv = 2;
		this.r = 0;
		this.g = 255;
		this.b = 0;
		this.rgba = 0.5;
		break;
		
		case "BLUE":
		this.taille = random(size*0.5, size*0.75);
		if(guide)
			this.taille = size*0.5;
		this.x = 0;
		this.y = height*0.2;
		this.score = -2;
		this.r = 0;
		this.g = 0;
		this.b = 255;
		this.rgba = 0.5;
		break;
		
		case "PURPLE":
		this.taille = random(size, size*1.25);
		if(guide)
			this.taille = size;
		this.x = 0;
		this.y = height*0.25;
		this.score = 3;
		this.shrink = 4;
		this.r = 191;
		this.g = 0;
		this.b = 191;
		this.rgba = 0.5;
		break;
		
		case "WHITE":
		this.taille = random(size*0.5, size*0.75);
		if(guide)
			this.taille = size*0.5;
		this.x = 0;
		this.y = height*0.35;
		this.score = 3;
		this.r = 255;
		this.g = 255;
		this.b = 255;
		this.rgba = 150;
		break;
		
		case "BAG":
		this.score = 2;
		this.taille = random(size, size*1.5);
		if(guide)
			this.taille = size;
		this.x = 0;
		this.y = height*0.4;
		this.r = 255;
		this.g = 0;
		this.b = 0;
		this.rgba = 0.5;
		break;
		
		case "RAINBOW":
		this.taille = size*1.5;
		this.x = height*0.2;
		this.y = height*0.35;
		this.score = 10;
		this.yv = 5;
		this.xv = 5;
		this.r = 255;
		this.g = 0;
		this.b = 0;
		break;
		
		case "AWAY":
		this.taille = size*1.5;
		this.x = height*0.35;
		this.y = height*0.35;
		this.score = 10;
		this.xv = 5;
		this.yv = 5;
		this.r = 125;
		this.g = 125;
		this.b = 125;
		this.rgba = 175;
		break;
		
		case "DRAGON":
		this.taille = size*5;
		this.x = 0;
		this.y = height*0.5;
		this.score = 15;
		this.r = 255;
		this.g = 0;
		this.b = 0;
		break;
		
		case "GROWING":
		this.taille = size*1.5;
		this.x = height*0.1;
		this.y = height*0.2;
		this.score = 12;
		this.shrink = 2;
		this.growth = 0.75;
		this.r = 0;
		this.g = 0;
		this.b = 255;
		this.rgba = 0.5;
		break;
		
		case "CAKE":
		this.taille = size*2;
		this.x = height*0.1;
		this.y = 0;
		this.score = 0;
		this.r = 0;
		this.g = 0;
		this.b = 0;
		this.rgba = 0.5;
		break;
		
		case "DIVIDE":
		this.taille = size*2.5;
		this.x = height*0.3;
		this.y = 0;
		this.score = 0;
		this.r = 0;
		this.g = 255;
		this.b = 0;
		this.rgba = 0.5;
		break;
		
		case "DIVIDE2":
		this.taille = size*1.25;
		this.x = height*0.25;
		this.y = height*0.225;
		this.score = 0;
		this.r = 0;
		this.g = 255;
		this.b = 0;
		this.rgba = 0.5;
		break;
		
		case "DIVIDE3":
		this.taille = size*0.625;
		this.x = height*0.4;
		this.y = height*0.25;
		this.score = 4;
		this.r = 0;
		this.g = 255;
		this.b = 0;
		this.rgba = 0.5;
		break;
		
		case "INVINCIBLE":
		this.taille = size*1.5;
		this.x = height*0.5;
		this.y = height*0.85;
		this.score = 10;
		this.r = 200;
		this.g = 100;
		this.b = 0;
		this.rgba = 0.5;
		break;
		
		case "MULTIPLY":
		this.taille = size*1.5;
		this.x = height*0.5;
		this.y = height*0.7;
		this.score = 5;
		this.r = 200;
		this.g = 200;
		this.b = 0;
		this.rgba = 0.5;
		break;
		
		case "LUCK":
		this.taille = size;
		this.x = height*0.5;
		this.y = height*0.6;
		this.score = floor(random(-25, 50));
		this.r = 0;
		this.g = 255;
		this.b = 0;
		this.rgba = 0.5;
		break;
		
		case "TP":
		this.taille = size;
		this.x = height*0.6;
		this.y = height*0.55;
		this.score = 13;
		this.r = 0;
		this.g = 100;
		this.b = 100;
		this.rgba = 0.5;
		break;
		
		case "ASSEMBLING":
		this.taille = objects.length*25;
		if(guide)
			this.taille = size*2.5;
		this.x = height*0.55;
		this.y = 0;
		this.score = objects.length*2;
		this.r = 255;
		this.g = 150;
		this.b = 50;
		this.rgba = 0.5;
		break;
		
		case "SPAWNING":
		this.taille = size*2.5;
		this.x = height*0.55;
		this.y = height*0.25;
		this.score = 5;
		this.r = 100;
		this.b = 255;
		this.g = 50;
		this.rgba = 0.5;
		break;
		
		case "BIGRED":
		this.score = 2;
		this.taille = random(size*0.6, size*0.8);
		this.r = 255;
		this.g = 0;
		this.b = 0;
		this.lifered = 2;
		break;
		
		case "FASTER":
		this.taille = random(size*0.5, size*0.75);
		this.score = 2;
		this.r = 200;
		this.g = 0;
		this.b = 200;
		break;
		
		case "EFFRAY":
		this.taille = random(size*0.5, size*0.8);
		this.score = 3;
		this.r = 100;
		this.g = 255;
		this.b = 50;
		this.yv = 0.5;
		this.xv = 0.5;
		break;
		
		default:
		console.log("couleur invalide");
	}
	if(!guide && !first) {
	this.x = random(this.taille/2, windowWidth-this.taille/2);
	this.y = random(this.taille/2, windowHeight-this.taille/2);
	}
	this.alive = true;
	this.color = color;
	/*if(!guide && !waves.waveNumber < 1 && ((this.x - windowWidth/15*14) < windowWidth/30 && (this.y - windowHeight/2) < windowWidth/30 || this.x < height*0.1 && this.y < height*0.1 || (this.x - width/2) < height*0.1 && (this.y - height*0.9) < height*0.1)) {
		objects.splice(-1)
		randomObject();
	}*/
	this.draw = function(){
		if(this.alive){
			noTint();
			if(guide) {
				rectMode(CORNER);
				imageMode(CORNER);
			}
			else {
			rectMode(CENTER);
			imageMode(CENTER);
			}
			fill(this.r, this.g, this.b, this.rgba);
			rect(this.x, this.y, this.taille, this.taille);
		
		if(this.color == "GROWING")
			image(img, this.x, this.y, this.taille, this.taille);
		if(this.color == "HARDCORE" && hardcore)
			image(hard,this.x,this.y,this.taille,this.taille);
		if(this.color == "MUTING" && mute)
			image(muting,this.x,this.y,this.taille,this.taille);
		if(this.color == "MUTING" && !mute)
			image(unmuting,this.x,this.y,this.taille,this.taille);
		if(this.color == "INVINCIBLE" && objects.length > 1)
			image(img4, this.x, this.y, this.taille, this.taille);
		if(this.color == "INVINCIBLE" && objects.length < 2)
			image(img5, this.x, this.y, this.taille, this.taille);
		if(this.color == "MULTIPLY")
			image(img6, this.x, this.y, this.taille, this.taille);
		if(this.color == "ASSEMBLING")
			image(img7, this.x, this.y, this.taille, this.taille);
		if(this.color == "TP")
			image(img8, this.x, this.y, this.taille, this.taille*1.5);
		if(this.color == "BLUE")
			image(img9, this.x, this.y, this.taille, this.taille);
		if(this.color == "BAG")
			image(img10, this.x, this.y, this.taille*2, this.taille);
		if(this.color == "CAKE")
			image(img11, this.x, this.y, this.taille, this.taille);
		if(this.color == "GREEN")
			image(img12, this.x, this.y, this.taille, this.taille);
		if(this.color == "DIVIDE" || this.color == "DIVIDE2" || this.color == "DIVIDE3")
			image(img14, this.x, this.y, this.taille, this.taille);
		if(this.color == "PURPLE")
			image(img15, this.x, this.y, this.taille, this.taille);
		if(this.color == "SPAWNING")
			image(img17, this.x, this.y, this.taille, this.taille);
		if(this.color == "RED")
			image(img18, this.x, this.y, this.taille, this.taille);
		if(this.color == "LUCK")
			image(img21, this.x, this.y, this.taille, this.taille);
		if(this.color == "DRAGON")
			image(img22, this.x, this.y, this.taille, this.taille);
		}
	}
	/*this.closer = function(){
		return (abs(mouseX - this.x) < this.taille*1.5 && abs(mouseY - this.y) < this.taille*1.5);
	}*/
		this.tick = function(){
			this.hover = function(){
		if(!guide)
			return (abs(mouseX - this.x) < this.taille/1.5 && abs(mouseY - this.y) < this.taille/1.5);
		else
			return (abs(mouseX - (this.x + this.taille/2)) < this.taille/2 && abs(mouseY - (this.y + this.taille/2)) < this.taille/2);
			}
			if(!guide) {
		 		if(this.color == "GREEN" || this.color == "RAINBOW" || this.color == "AWAY" || this.color == "EFFRAY"){
			this.x += this.xv;
			this.y += this.yv;
			if(this.x < this.taille/2 || this.x > width - this.taille/2){
				this.xv *= -1;
			}
			if(this.y < this.taille/2 || this.y > windowHeight - this.taille/2){
				this.yv *= -1;
			}
		}
	
	if(this.color == "AWAY" && this.hover()) {
		this.xv = 12.5;
		this.yv = 12.5;
	}
	/*if(this.color == "EFFRAY" && this.closer()) {
		this.xv = 1;
		this.yv = 1;
	}*/
	if(this.color == "SPAWNING" && this.alive && spawn) {
		setInterval(function(){
			if(!stop && !pauseActive) {
				randomObject();
				replicator.play();
			}
		}, 1500)
		spawn = false;
	}
	
	/*if(this.color == "EFFRAY") {
		this.x += (this.awayX -= mouseX/1000);
		this.y += (this.awayY -= mouseY/1000);
		if(this.x < this.taille/2 || this.x > width - this.taille/2){
			this.xv *= -1;
		}
		if(this.y < this.taille/2 || this.y > windowHeight - this.taille/2){
			this.yv *= -1;
		}
	}*/
	if(this.color =="BLUE") {
		if(waves.chrono.time() > 5000 && waves.waveNumber < 10)
			this.alive = false;
		if(waves.chrono.time() > 10000 && waves.waveNumber > 10)
			this.alive = false;
	}
	if(this.color == "CAKE" && waves.chrono.time() > 14000)
		this.alive = false;
	if(this.color == "GROWING")
		this.taille += this.growth;
		
		if(this.color == "PURPLE" || this.color == "GROWING"){
			if(this.hover() && mouseIsPressed)
				this.taille -= this.shrink;
			
			if(this.taille < 1/2.3*height*0.1 && this.alive){
				this.alive = false;
				score += this.score*diff;
			}
		}
		
		if(multi && one) {setInterval(function(){
			multiply = !multiply
		}, 1500)
		one = false;
		}
		
		if(multiply && doit && !doit2 && this.color == "MULTIPLY") { /*auto-replication de MULTIPLY*/
			for(let i = 0; i < multiplyNumber; i++) {
				objects.push(new Objet("MULTIPLY"));
			replication.play();
			}
			doit = false;
			doit2 = true;
		}
		
		if(doit2 && !doit && !multiply && this.color == "MULTIPLY") {
				multiplyNumber *= 2; 
			doit = true;
			doit2 = false;
		}
}
if(once) {setInterval(function(){
			black = !black
		}, 2000)
		once = false;
		}
		
		if(dragonne) {setInterval(function(){
			invulnerab = !invulnerab
		}, 3000)
		dragonne = false;
		}
		
		if(invulnerab && this.color == "DRAGON")
			this.rgba = 100;
		if(!invulnerab && this.color == "DRAGON")
			this.rgba = 35;
		
		if(!black && this.color == "WHITE") {
			this.r = 255;
			this.g = 255;
			this.b = 255;
			this.rgba = 150;
		}
		if(black && this.color == "WHITE") {
			this.r = 255;
			this.g = 255;
			this.b = 255;
			this.rgba = 25;
		}
	if(this.color == "RAINBOW") {
		let step = 25;
		if(this.r >= 255 && this.b <= 0 && this.g < 255)
			this.g += step;
		if(this.g >= 255 && this.r > 0)
			this.r -= step;
		if(this.g >= 255 && this.r <= 0 && this.b < 255)
			this.b += step;
		if(this.b >= 255 && this.g > 0)
			this.g -= step;
		if(this.b >= 255 && this.g <= 0 && this.g < 255)
			this.r += step;
		if(this.r >= 255 && this.b > 0)
			this.b -= step;
	}
}
}

// without this p5 calls mousePressed for the touch and again for the click the browser derives from it
function touchStarted() {}

function mousePressed() {
var deadcore = undefined;
	if(cooldown >= 1 && !first && !guide && !pauseActive)
		cooldown -= 1;
	for(O of objects){
		if (!pauseActive && !end && cooldown >= 1) {
		laser.play();
		laser.volume = 0.5;
		if (O.hover() && O.alive && !guide){
		deadcore = true;
			if(!(O.color == "TP" && teleport > 1 || O.color == "PURPLE" ||O.color == "CAKE"|| O.color == "GROWING" || O.color == "RAINBOW" && vie > 1 || O.color == "ASSEMBLING" && life > 0 || O.color == "INVINCIBLE" && objects.length > 1 || O.color == "DRAGON" && invulnerab || O.color == "HARDCORE" || O.color == "MUTING"/*|| O.color == "BIGRED" && O.lifered == "0"*/)){
				O.alive = false;
				if(hardcore)
				score += O.score*2*diff;
				else
				score += O.score*diff;
				if(O.color == "ASSEMBLING" || O.color == "BAG" || O.color == "GREEN" || O.color == "MULTIPLY" || O.color == "SPAWNING" || O.color == "BLUE") {
					explosion.play();
					explosion.volume = 0.5;
					if(O.color == "ASSEMBLING")
					borg.pause();
				}
				else {
					arg.play();
					arg.volume = 0.1;
				}
				if(O.color == "LUCK" && O.score > 25)
					luck.play();
			}
			if(O.color == "SPAWNING")
			stop = true;
			if(O.color == "CAKE") {
				end = true;
				pausefunction();
				txtfinlose = "THE CAKE IS A LIE";
			}
			if(O.color == "BAG") {
				objects.push(new Objet("RED"));
				objects.push(new Objet("RED"));
				objects.push(new Objet("RED"));
			}
			if(O.color == "TP" && teleport > 0) {
				portal.play();
				portal.volume = 0.4;
				teleport -= 1;
				O.alive = false;
				objects.push(new Objet("TP"));
			}
			if(O.color == "HARDCORE")
				hardcore = !hardcore;
			if(O.color == "MUTING")
				mute = !mute;
			if(O.color == "BEBE")
				objects.splice(0);
			if(O.color == "NORMAL") {
				objects.splice(0);
				diff += 1;
			}
			if(O.color == "EXPERT") {
				objects.splice(0);
				diff += 1.5;
			}
			/*if(O.color == "BIGRED" && O.lifered > 0)
				O.lifered -= 1;*/
			if(O.color == "ASSEMBLING")
				life -= 1;
			if(O.color == "MULTIPLY")
				multiplyNumber -= 1;
			if(O.color == "INVINCIBLE" && objects.length > 1)
				alert("Tuez d'abord les autres pixels");
			if(O.color == "DIVIDE") {
				objects.push(new Objet("DIVIDE2"));
				objects.push(new Objet("DIVIDE2"));
			}
			if(O.color == "DIVIDE2") {
				objects.push(new Objet("DIVIDE3"));
				objects.push(new Objet("DIVIDE3"));
			}
			if(O.color == "RAINBOW") {
				vie -= 1;
				O.xv = 12.5;
				O.yv = 12.5;
			}
		}
		}
		if (O.hover() && guide){
			if(O.color == "BAG")
				alert("Lorsque ce vaisseau de transport est détruit, il débarque 3 clone trooper de star wars (dont il ne reste que les casques, qui ont résistés à l'explosion ! N'oubliez jamais votre casque ! ref : Bombastic casques SWBF1)");
			if(O.color == "RED")
				alert("Un casque de stormtrooper de star wars, il ne sait pas bouger car il n'a qu'une tête, pas de jambes ou de corps (qui seraient inutiles sans propulseurs dans l'espace)");
			if(O.color == "BLUE")
				alert("Ne cliquez pas sur la bombe ou il vous fera perdre des points en explosant. Elle disparaîtra tout seul après 5-10 secondes.");
			if(O.color == "WHITE")
				alert("Celui ci passera de totalement visible à presque invisible toutes les 2 secondes, le temps de recharge de son système de camouflage bon marché");
			if(O.color == "GREEN")
				alert("Les martiens nous envaissent !!! Faites exploser ces soucoupes, capables d'esquiver les tirs");
			if(O.color == "PURPLE")
				alert("Laissez appuyé sur cette orbe pour la détruire");
			if(O.color == "GROWING")
				alert("Ce trou noir se nourrit de la matière... et oui, même dans le vide. Pratique non ?");
			if(O.color == "CAKE")
				alert("THE CAKE IS A LIE en référence au jeu portal. Il n'est pas conseillé d'en manger...");
			if(O.color == "DIVIDE")
				alert("Quand on le détruit il se divisera en d'autres plus petits que lui, comme le slime de minecraft");
			if(O.color == "DIVIDE2")
				alert("Le slime de minecraft moyen, il se divisera en deux minus quand on clique dessus");
			if(O.color == "DIVIDE3")
				alert("Le plus petit slime de minecraft. En fait il se divise en deux mais ils sont tellement petits qu'on les ignore. Non je déconne sa matière est dispersée dans le vide");
			if(O.color == "INVINCIBLE")
				alert("Celui ci ne peut être détruit que si il est le seul restant car il utilise leur énergie pour créer un bouclier (oui, doré)");
			if(O.color == "ASSEMBLING")
				alert("Tel le collectif borg de star trek, plus il y aura d'autre entités plus il sera puissant et il faudra l'attaquer plus de fois, mais plus il rapportera gros en point. Ne vous laissez pas assimiler !");
			if(O.color == "SPAWNING")
				alert("Il fait apparaître une autre entité toutes les secondes... à partir d'énergie comme celui de star trek. Quelle énergie ? Mais j'en sais rien moi !");
			if(O.color == "MULTIPLY")
				alert("Tuez le vite avant qu'il ne se réplique comme dans stargate et qu'il n'envahissent la galaxie, car pour chaquun d'entre eux un autre est créé. Vous pourriez aussi utiliser l'arme des anciens... mais O'Neil ne l'a pas encore construite. Dommage pour toi. En fait c'est moi qui vait devoir m'y coller, mais bon j'y connais pas grand chose, moi, a la technologie des anciens !");
			if(O.color == "RAINBOW")
				alert("Il bouge, fait toutes les couleurs de l'arc en ciel et bouge encore plus vite après avoir été attaqué. Non, il ne chie pas des arc en ciel xD");
			if(O.color == "AWAY")
				alert("Il est camouflé, avec un système de qualité cette fois ; il est actif constamment ! Quand il se saura détecté il ira plus vite et s'éloignera !");
			if(O.color == "TP")
				alert("Il se téléporte les 3 premières fois qu'il est attaqué et ensuite... se téléporte en dehors de votre écran pour revenir plus tard. Basé sur les portails de portal, mais chuut c'est un secret");
			if(O.color == "LUCK")
				alert("Êtes vous chanceux ? Vous avez intérêt à l'être car sinon il vous fera perdre des points HAHAHAHA ! Mais bon vous avez plus de chance de gagner gros");
			if(O.color == "DRAGON")
				alert("Pas de princesse a sauver, mais il deviendra invincible tant qu'il est entouré de flammes, attaquez le lorsqu'il se tapit dans l'ombre et qu'il récupère sa force !");
			if(O.color == "HARDCORE")
				alert("Dans ce mode vous perdez si vous rater un tir. Les balles sont précieuses !");
		}
	}
	if(hoover() && pauseActive && cheat && !first && !guide) {
		objects.splice(0);
		cheat = false;
		stop = true;
	}
	if(!O.hover() && !end && !deadcore && !Guide() && !hover() && !hoover() && !pauseActive && !guide && !first && hardcore) {
		pausefunction();
		end = true;
	}
	if(pauseActive && !end && !guide || hover() && !end && pauseNumber > 0 && !guide)
		pausefunction();
	if(hover() && guide)
		alert("Tout simplement un bouton pour arrêter le temps ou le relancer, (laisser appuyer et faire glisser son pouce avant de relacher sur tel) Non on ne peut pas voyager dans le temps avec, dommage !");
	if(hoover() && guide)
		alert("Ce bouton, seulement utilisable pendant que le jeu est en pause, supprimera tout sur l'écran (sauf le bouton pause, le txt et les images allant avec ceux ci bien sur) mais cela fera apparaître la vague suivante, non affectée par les radiations !");
	if(heart() && guide)
		alert("Ce coeur est très utile pour savoir si vous êtes prêt de perdre, plus il est rouge plus la fin est proche, il finira par se briser, ou pas");
	if(Guide()) {
		guide = !guide
		if(guide) {
		waves.chrono.stop();
		objects.push(new Objet("RAINBOW"));
		objects.push(new Objet("GROWING"));
		objects.push(new Objet("DIVIDE"));
		objects.push(new Objet("DIVIDE2"));
		objects.push(new Objet("DIVIDE3"));
		objects.push(new Objet("INVINCIBLE"));
		objects.push(new Objet("ASSEMBLING"));
		objects.push(new Objet("AWAY"));
		objects.push(new Objet("MULTIPLY"));
		objects.push(new Objet("TP"));
		objects.push(new Objet("CAKE"));
		objects.push(new Objet("SPAWNING"));
		objects.push(new Objet("LUCK"));
		objects.push(new Objet("DRAGON"));
		objects.push(new Objet("RED"));
		objects.push(new Objet("GREEN"));
		objects.push(new Objet("BLUE"));
		objects.push(new Objet("PURPLE"));
		objects.push(new Objet("WHITE"));
		objects.push(new Objet("BAG"));
		}
		else {
			objects.splice(-20);
			waves.chrono.resume();
		}
	}
	if(rating())
		console.log("Non fonctionnel");
	if(end && heart() || win && heart()) {
		objects.splice(0);
		waves = new Waves;
		score = 0;
		waves.chrono.start = undefined;
		win = false;
		end = false;
		guide = false;
		hardcore = false;
		first = true;
		cheat = true;
		randomLose();
		randomWin();
		randomStart();
		if(pauseActive) pausefunction();
		diff = 1;
		irradiation = 0;
		pauseNumber = 30;
		lol = random(2,15);
		objects.push(new Objet("BEBE"));
		objects.push(new Objet("NORMAL"));
		objects.push(new Objet("EXPERT"));
		objects.push(new Objet("HARDCORE"));
		objects.push(new Objet("MUTING"));
	}
}

// Composed for this game by a local AI (scripts/virusion_songs.py): the 2017 songs were other artists'.
function nextSong() {
	if(playlist.length == 0)
		playlist = shuffle(["invasion", "orbite", "pixels", "hardcore"]);
	// one element for every song: a phone only lets a player go on by itself once a tap has started it
	song = song || new Audio();
	song.src = "song/" + (bossColor ? "boss-" + bossColor.toLowerCase() : playlist.pop()) + ".mp3";
	song.loop = bossColor != "";
	song.volume = 0.2;
	song.onended = nextSong;
	playSong();
}

// a browser may refuse until the next tap; render() asks again
function playSong() {
	song.play().catch(() => {});
}

function randomBoss() {
	var boss = floor(random(0,12));

	switch(boss) {
		case 0:
			vie = 2;
			objects.push(new Objet("RAINBOW"));
			break;
		case 1:
			objects.push(new Objet("GROWING"));
			break;
		case 2:
			objects.push(new Objet("DIVIDE"));
			slime.play();
			slime.volume = 0.7;
			break;
		case 3:
			objects.push(new Objet("INVINCIBLE"));
			break;
		case 4:
			objects.push(new Objet("ASSEMBLING"));
			life += objects.length;
			borg.play();
			break;
		case 5:
			objects.push(new Objet("AWAY"));
			break;
		case 6:
			multiplyNumber = 0.5;
			objects.push(new Objet("MULTIPLY"));
			multi = true;
			break;
		case 7:
			teleport = 3;
			objects.push(new Objet("TP"));
			break;
		case 8:
			objects.push(new Objet("CAKE"));
			break;
		case 9:
			objects.push(new Objet("SPAWNING"));
			spawn = true;
			stop = false;
			break;
		case 10:
			objects.push(new Objet("LUCK"));
			break;
		case 11:
			objects.push(new Objet("DRAGON"));
			dragon.play();
			dragon.volume = 0.5;
			break;
		default:
			vie = 2;
			objects.push(new Objet("RAINBOW"));
	}
	bossColor = objects[objects.length - 1].color;
	if(song) nextSong();
}

function randomWin() {
	var txt2 = floor(random(0,5));
	
	if(first)
		switch(txt2) {
		case 0:
			txtfinwin = "Certe vous avez gagné, mais quoi ? De l'honneur, de la satisfaction, le jeu, du plaisir?.. En tout cas vous avez perdu du temps.";
			break;
		case 1:
			txtfinwin = "De toute façon il était trop facile.";
			break;
		case 2:
			txtfinwin = "Sauriez vous gagner en mode hardcore ?";
			break;
		case 3:
			txtfinwin = "Pas mal pour un débutant";
			break;
		case 4:
			txtfinwin = "Magnifique ! Quel talent.";
			break;
		case 5:
			txtfinwin = "Vous avez gagné. Oui c'est tout. A quoi vous vous attendiez ? :D"
			break;
		case 6:
			txtfinwin = "Pas de pub dans ce jeu... votre bonheur me suffit :D";
			break;
		default:
			txtfinwin = "GG WP";
			break;
		}
}

function randomLose() {
	var txt = floor(random(0,9));

		switch(txt) {
		case 0:
			txtfinlose = "Vous pouvez faire mieux que ça non ?";
			break;
		case 1:
			txtfinlose = "Je vous ai peut-être surestimé.";
			break;
		case 2:
			txtfinlose = "Alleeeeeez ! Une autre partie !";
			break;
		case 3:
			txtfinlose = "Vous n'allez quand même pas déja abandonner ?";
			break;
		case 4:
			txtfinlose = "Il est easy ce jeu pourtant..."
			break;
		case 5:
			txtfinlose = "Game Over !";
			break;
		case 6:
			txtfinlose = "Ne vous inquiétez pas les coeurs sont illimités, et gratuit !";
			break;
		case 7:
			txtfinlose ="Pas de pub dans ce jeu... votre bonheur me suffit :D";
			break;
		case 8:
			txtfinlose ="Attention aux serpents, ils mordent (dans le vide, mais ouiiiii) qui a dit que ce jeu était réaliste ?";
			break;
		default:
			txtfinlose = "Vous avez perdu (ça se voit, non ?)";
			break;
	}
}

function randomStart() {
	var start = floor(random(0,16));
	
	switch(start) {
		case 0:
			txtstart = "Commencer ou ne pas commencer, telle est la question... que vous vous posez !";
			break;
		case 1:
			txtstart = "Le premier pas est le plus difficile, suivre c'est facile.";
			break;
		case 2:
			txtstart = "Tout commence ici, mais vers où ?";
			break;
		case 3:
			txtstart = "Il n'y a pas d'autre chemin vers la victoire que l'essai !";
			break;
		case 4:
			txtstart = "Osez vous commencer ? Il vous suffit de cliquer sur un des carrés.";
			break;
		case 5:
			txtstart = "Plus la difficulté est haute, plus vite vous gagnez des points !";
			break;
		case 6:
			txtstart = "N'hésitez pas à reporter des problèmes, améliorations... au développeur ! Ce jeu en a bien besoin, non ?";
			break;
		case 7:
			txtstart ="Il y a beaucoup de chemins menant à la défaite mais un à la victoire !";
			break;
		case 8:
			txtstart ="Ne me dites pas que vous avez la flemme de commencer... c'est tellement simple !";
			break;
		case 9:
			txtstart ="Essayez le mode hardcore, il a été tellement dur à programmer !";
			break;
		case 10:
			txtstart ="Avez vous vu le guide ? Il peut vous aider (c'est quand même pour ça que c'est un guide...)";
			break;
		case 11:
			txtstart ="Attention, les serpents mordent ! Mais seulement si vous les énervez.";
			break;
		case 12:
			txtstart ="La flèche du haut active la bombe nucléaire, avec une autre touche secrète... sur tel ? va sur pc alors";
			break;
		case 13:
			txtstart ="La bombe nucléaire peut seulement être activée quand le jeu est en pause (sécurité)";
			break;
		case 14:
			txtstart ="THE CAKE IS A LIE !";
			break;
		case 15:
			txtstart ="Vous pouvez couper le son en cliquant sur l'icone de volume";
			break;
		default:
			txtstart ="Lancement du jeu sur votre commande";
			break;
	}
}

function randomObject(){
	var pixel = floor(random(0,8));

	switch(pixel){
		case 0:
			objects.push(new Objet("RED"));
			break;
		case 1:
			if(waves.waveNumber > 2)
			objects.push(new Objet("GREEN"));
			break;
		case 2:
			if(waves.waveNumber > 4)
				objects.push(new Objet("BLUE"));
				break;
		case 3:
			if(waves.waveNumber > 6)
			objects.push(new Objet("PURPLE"));
			break;
		case 4:
			if(waves.waveNumber > 8)
			objects.push(new Objet("WHITE"));
			break;
		case 5:
			break;
		case 6:
			if(waves.waveNumber > 10)
			objects.push(new Objet("BAG"));
			break;
		case 7:
			/*objects.push(new Objet("EFFRAY"));*/
			break;
		/*case 8:
			objects.push(new Objet("BIGRED"));
			break;
		case 9:
			objects.push(new Objet("FASTER"));
			break;*/
		default:
			objects.push(new Objet("RED"));
		}
}

function dist(a, b){
	return abs(a - b);
}