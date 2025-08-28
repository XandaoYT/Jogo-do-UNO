const socket = io();
let room='', playerId='';

const soundDraw = new Audio('https://freesound.org/data/previews/256/256113_3263906-lq.mp3');
const soundPlay = new Audio('https://freesound.org/data/previews/109/109662_945474-lq.mp3');
const soundWin = new Audio('https://freesound.org/data/previews/341/341695_3248244-lq.mp3');
const soundSkip = new Audio('https://freesound.org/data/previews/353/353925_5121236-lq.mp3');
const soundDraw2 = new Audio('https://freesound.org/data/previews/256/256113_3263906-lq.mp3');

document.getElementById('joinBtn').onclick = () => {
    room = document.getElementById('roomInput').value.trim();
    if(!room) return alert('Digite o nome da sala');
    socket.emit('joinGame', room);
    playerId = socket.id;
};

document.getElementById('drawBtn').onclick = () => {
    if(!room) return alert('Entre em uma sala');
    socket.emit('drawCard', room);
    soundDraw.play();
    setTimeout(()=>socket.emit('aiTurn', room), 1000);
};

socket.on('update', state=>{
    renderGame(state);
});

function renderGame(state){
    const playerHandDiv = document.getElementById('playerHand');
    playerHandDiv.innerHTML = '';
    const hand = state.hands[playerId] || [];
    hand.forEach(card=>{
        const c = document.createElement('div');
        c.className = 'card '+(card.color||'wild');
        c.textContent = card.type==='number'?card.value:card.type.toUpperCase();
        c.onclick = ()=>{
            socket.emit('playCard', room, card);
            soundPlay.play();
            c.classList.add('animate');
            setTimeout(()=>c.classList.remove('animate'),500);
            setTimeout(()=>socket.emit('aiTurn', room),1000);
        }
        playerHandDiv.appendChild(c);
    });

    const topDiv = document.getElementById('topCard');
    topDiv.innerHTML = '';
    if(state.discard.length>0){
        const top = state.discard[state.discard.length-1];
        const c = document.createElement('div');
        c.className = 'card '+(top.color||'wild');
        c.textContent = top.type==='number'?top.value:top.type.toUpperCase();
        topDiv.appendChild(c);
        topDiv.classList.add('zoom');
        setTimeout(()=>topDiv.classList.remove('zoom'),300);
    }

    const opponentsDiv = document.getElementById('opponentsHands');
    opponentsDiv.innerHTML = '';
    for(const id in state.hands){
        if(id===playerId) continue;
        const div = document.createElement('div'); div.className='opponentHand';
        div.textContent = `${id==='AI'?'Máquina':'Oponente'} (${state.hands[id].length} cartas)`;
        opponentsDiv.appendChild(div);
    }
}
