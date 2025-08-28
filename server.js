const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
app.use(express.static(__dirname));
const server = http.createServer(app);
const io = new Server(server);

let rooms = {};

function createDeck(){
    const colors = ['red','yellow','green','blue'];
    const actions = ['skip','reverse','draw2'];
    let deck=[];
    colors.forEach(c=>{
        deck.push({color:c,type:'number',value:0});
        for(let v=1;v<=9;v++){deck.push({color:c,type:'number',value:v}); deck.push({color:c,type:'number',value:v});}
        actions.forEach(a=>{deck.push({color:c,type:a}); deck.push({color:c,type:a});});
    });
    for(let i=0;i<4;i++){deck.push({type:'wild'}); deck.push({type:'wild+4'});}
    deck.sort(()=>Math.random()-0.5);
    return deck;
}

function dealHands(deck, players){
    let hands = {};
    players.forEach(p=>hands[p]=[]);
    for(let i=0;i<7;i++){
        players.forEach(p=>{
            if(deck.length>0) hands[p].push(deck.pop());
        });
    }
    return hands;
}

function getAIPlay(hand, top){
    for(const card of hand){
        if(card.type==='wild'||card.type==='wild+4') return card;
        if(top.type==='wild'||top.type==='wild+4'){
            if(card.color===top.chosenColor) return card;
        } else if(card.color && card.color===top.color) return card;
        else if(card.type==='number' && top.type==='number' && card.value===top.value) return card;
        else if(card.type===top.type && card.type!=='number') return card;
    }
    return null;
}

io.on('connection', socket=>{
    console.log('Novo jogador:', socket.id);

    socket.on('joinGame', room=>{
        socket.join(room);
        if(!rooms[room]) rooms[room]={players:[], deck:createDeck(), discard:[], hands:{}};
        rooms[room].players.push(socket.id);
        rooms[room].hands[socket.id]=[];
        rooms[room].hands = dealHands(rooms[room].deck, rooms[room].players);
        rooms[room].discard.push(rooms[room].deck.pop());
        io.to(room).emit('update', rooms[room]);
    });

    socket.on('playCard', (room, card)=>{
        const r = rooms[room];
        const hand = r.hands[socket.id];
        const idx = hand.findIndex(c=>c.id===card.id || JSON.stringify(c)===JSON.stringify(card));
        if(idx>=0) hand.splice(idx,1);
        if(card.type==='wild'||card.type==='wild+4'){
            if(!card.chosenColor) card.chosenColor = ['red','yellow','green','blue'][Math.floor(Math.random()*4)];
        }
        r.discard.push(card);
        io.to(room).emit('update', r);
    });

    socket.on('drawCard', room=>{
        const r = rooms[room];
        const card = r.deck.pop();
        r.hands[socket.id].push(card);
        io.to(room).emit('update', r);
    });

    socket.on('aiTurn', room=>{
        const r = rooms[room];
        const aiId='AI';
        if(!r.hands[aiId]) r.hands[aiId]=[];
        if(r.hands[aiId].length===0){
            for(let i=0;i<7;i++) if(r.deck.length>0) r.hands[aiId].push(r.deck.pop());
        }
        const card = getAIPlay(r.hands[aiId], r.discard[r.discard.length-1]);
        if(card){
            const idx = r.hands[aiId].findIndex(c=>JSON.stringify(c)===JSON.stringify(card));
            if(idx>=0) r.hands[aiId].splice(idx,1);
            if(card.type==='wild'||card.type==='wild+4'){
                card.chosenColor=['red','yellow','green','blue'][Math.floor(Math.random()*4)];
            }
            r.discard.push(card);
        } else {
            if(r.deck.length>0) r.hands[aiId].push(r.deck.pop());
        }
        io.to(room).emit('update', r);
    });

    socket.on('disconnect', ()=>{
        for(const room in rooms){
            rooms[room].players = rooms[room].players.filter(id=>id!==socket.id);
            delete rooms[room].hands[socket.id];
            io.to(room).emit('update', rooms[room]);
        }
        console.log('Jogador desconectado:', socket.id);
    });
});

server.listen(3000, ()=>console.log('Servidor rodando em http://localhost:3000'));
