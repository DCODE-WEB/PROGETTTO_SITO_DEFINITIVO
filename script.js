
// Seleziona gli elementi DOM necessari per interagire con la pagina
const chatMessages = document.getElementById('chat-messages'); // Elemento contenitore dei messaggi
const userInput = document.getElementById('user-input'); // Campo di input per i messaggi utente
const sendButton = document.getElementById('send-button'); // Pulsante per inviare messaggi
const newChatBtn = document.getElementById('new-chat-btn'); // Pulsante per creare nuova chat
const chatList = document.getElementById('chat-list'); // Lista delle chat nella sidebar

// Seleziona elementi del menu contestuale
const contextMenu = document.getElementById('context-menu'); // Menu contestuale
const copyBtn = document.getElementById('copy-chat'); // Pulsante copia
const duplicateBtn = document.getElementById('duplicate-chat'); // Pulsante duplica
const renameBtn = document.getElementById('rename-chat'); // Pulsante rinomina
const deleteBtn = document.getElementById('delete-chat'); // Pulsante elimina

// Variabili globali per gestire le chat
let chats = JSON.parse(localStorage.getItem('chats')) || []; // Carica chat salvate da localStorage o inizializza array vuoto
let currentChatId = null; // ID della chat attualmente selezionata
let selectedChatIdForMenu = null; // ID della chat su cui è stato fatto click destro


// Aggiungi event listener per il pulsante di invio
sendButton.addEventListener('click', sendMessage);

// Aggiungi event listener per il tasto Enter nell'input
userInput.addEventListener('keypress', function(e) {
  if (e.key === 'Enter') { // Se premuto Enter
    sendMessage(); // Invia messaggio
  }
});

// Aggiungi event listener per nuova chat
newChatBtn.addEventListener('click', createNewChat);

// Aggiungi event listener per i pulsanti del menu contestuale
copyBtn.addEventListener('click', function(e) {
  e.stopPropagation();
  copiaChat();
});

duplicateBtn.addEventListener('click', function(e) {
  e.stopPropagation();
  duplicaChat();
});

renameBtn.addEventListener('click', function(e) {
  e.stopPropagation();
  rinominaChat();
});

deleteBtn.addEventListener('click', function(e) {
  e.stopPropagation();
  eliminaChat();
});

// Chiudi menu contestuale quando clicchi altrove
document.addEventListener('click', function() {
  hideContextMenu();
});



// Carica le chat dalla lista e aggiorna la UI
function loadChats() {
  chatList.innerHTML = ''; // Svuota la lista esistente
  chats.forEach(chat => {
    const li = document.createElement('li'); // Crea un elemento lista
    li.className = 'chat-item'; // Assegna classe CSS
    li.textContent = chat.title; // Imposta il testo come titolo della chat
    li.dataset.id = chat.id; // Salva l'ID nel dataset per riferimento
    if (chat.id === currentChatId) li.classList.add('active'); // Evidenzia la chat attiva
    li.addEventListener('click', () => selectChat(chat.id)); // Aggiungi evento click
    li.addEventListener('contextmenu', (e) => showContextMenu(e, chat.id)); // Aggiungi evento right-click
    chatList.appendChild(li); // Aggiungi alla lista
  });
}

// Crea una nuova chat chiedendo il nome all'utente
function createNewChat() {
  const title = prompt('Inserisci il nome della nuova chat:');
  if (!title || title.trim() === '') return; // Se annulla o vuoto, esci

  const chatId = Date.now().toString(); // Genera ID unico basato su timestamp
  const newChat = {
    id: chatId,
    title: title.trim(),
    messages: [{ text: 'Ciao! Sono BoxyAi. Come posso aiutarti oggi?', sender: 'bot' }]
  };
  chats.push(newChat); // Aggiungi alla lista di chat
  saveChats(); // Salva in localStorage
  selectChat(chatId); // Seleziona la nuova chat
}

// Seleziona una chat esistente e carica i suoi messaggi
function selectChat(chatId) {
  currentChatId = chatId; // Imposta ID corrente
  const chat = chats.find(c => c.id === chatId); // Trova la chat nell'array
  if (chat) {
    chatMessages.innerHTML = ''; // Svuota area messaggi
    chat.messages.forEach(msg => addMessage(msg.text, msg.sender)); // Aggiungi ogni messaggio
  }
  loadChats(); // Ricarica la lista per aggiornare evidenziazione
}

// Salva le chat in localStorage
function saveChats() {
  localStorage.setItem('chats', JSON.stringify(chats));
}

// Gestisce l'invio di un messaggio
async function sendMessage() {
  const message = userInput.value.trim();
  if (message === '' || !currentChatId) return; // Se vuoto o nessuna chat selezionata, esci

  addMessage(message, 'user'); // Mostra messaggio nella UI
  const chat = chats.find(c => c.id === currentChatId); // Trova chat corrente
  chat.messages.push({ text: message, sender: 'user' }); // Aggiungi al array messaggi
  saveChats(); // Salva aggiornamenti
  userInput.value = ''; // Svuota input

  // Mostra indicatore di caricamento
  addMessage('⏳ BoxyAi sta scrivendo...', 'bot');
  
  // Ottieni risposta del bot (attendi la risposta)
  const botResponse = await getBotResponse(message);
  
  // Rimuovi l'indicatore di caricamento
  const lastMessage = chatMessages.lastChild;
  if (lastMessage && lastMessage.textContent.includes('⏳')) {
    lastMessage.remove();
  }
  
  // Aggiungi la risposta vera
  addMessage(botResponse, 'bot');
  chat.messages.push({ text: botResponse, sender: 'bot' }); // Aggiungi al array
  saveChats(); // Salva aggiornamenti
}

// Aggiunge un messaggio alla chat
function addMessage(text, sender) {
  const messageDiv = document.createElement('div'); // Crea div per messaggio
  messageDiv.className = `message ${sender}`; // Assegna classe basata su mittente
  messageDiv.textContent = text; // Imposta testo
  chatMessages.appendChild(messageDiv); // Aggiungi al contenitore
  chatMessages.scrollTop = chatMessages.scrollHeight; // Scorri in basso automaticamente
}

// Ottiene una risposta del bot usando Google Gemini API
async function getBotResponse(userMessage) {
  const GEMINI_API_KEY = 'AIzaSyDeaGpnQT0FkFDzcKWpZ-4n7Cyg-Hs44AI';
  if (!GEMINI_API_KEY || GEMINI_API_KEY === 'INSERISCI_LA_TUA_API_KEY_GEMINI') {
    console.warn('Gemini API key non impostata. Uso risposta locale di fallback.');
    return getLocalFallback(userMessage);
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: userMessage }]
          }]
        }),
      }
    );

    const result = await response.json();

    if (!response.ok || result.error) {
      console.error('Errore Gemini API:', result.error || response.statusText);
      return getLocalFallback(userMessage);
    }

    return result.candidates?.[0]?.content?.parts?.[0]?.text || getLocalFallback(userMessage);
  } catch (error) {
    console.error('Errore API:', error);
    return getLocalFallback(userMessage);
  }
}

function getLocalFallback(userMessage) {
  const lowerMessage = userMessage.toLowerCase();
  const responses = {
    'ciao': 'Ciao! Come stai?',
    'come stai': 'Sto bene, grazie! E tu?',
    'aiuto': 'Certo, dimmi come posso aiutarti.',
    'grazie': 'Prego! Sono qui per aiutarti.',
    'default': 'Mi dispiace, non ho capito. Puoi riformulare?'
  };
  return responses[lowerMessage] || responses['default'];
}


// Mostra il menu contestuale al right-click
function showContextMenu(e, chatId) {
  e.preventDefault(); // Previeni il menu di default del browser
  selectedChatIdForMenu = chatId; // Salva l'ID della chat selezionata
  contextMenu.style.display = 'block'; // Mostra il menu
  contextMenu.style.left = e.pageX + 'px'; // Posiziona menu all'X del click
  contextMenu.style.top = e.pageY + 'px'; // Posiziona menu all'Y del click
}

// Nascondi il menu contestuale
function hideContextMenu() {
  contextMenu.style.display = 'none';
}

// Copia intera chat negli appunti
function copiaChat() {
  const chat = chats.find(c => c.id === selectedChatIdForMenu);
  if (chat) {
    const textoDaCopiare = chat.messages.map(msg => `${msg.sender}: ${msg.text}`).join('\n');
    navigator.clipboard.writeText(textoDaCopiare).then(() => {
      alert('Chat copiata negli appunti!');
    });
  }
  hideContextMenu();
}

// Duplica una chat
function duplicaChat() {
  const chat = chats.find(c => c.id === selectedChatIdForMenu);
  if (chat) {
    const newChatId = Date.now().toString();
    const nuovaChat = {
      id: newChatId,
      title: chat.title + ' (copia)',
      messages: JSON.parse(JSON.stringify(chat.messages))
    };
    chats.push(nuovaChat);
    saveChats();
    loadChats();
    alert('Chat duplicata con successo!');
  }
  hideContextMenu();
}

// Rinomina una chat
function rinominaChat() {
  const chat = chats.find(c => c.id === selectedChatIdForMenu);
  if (chat) {
    const nuovoNome = prompt('Inserisci il nuovo nome della chat:', chat.title);
    if (nuovoNome && nuovoNome.trim() !== '') {
      chat.title = nuovoNome.trim();
      saveChats();
      loadChats();
      alert('Chat rinominata con successo!');
    }
  }
  hideContextMenu();
}

// Elimina una chat
function eliminaChat() {
  if (confirm('Sei sicuro di voler eliminare questa chat?')) {
    chats = chats.filter(c => c.id !== selectedChatIdForMenu);
    saveChats();
    if (currentChatId === selectedChatIdForMenu) {
      if (chats.length > 0) {
        selectChat(chats[0].id);
      } else {
        currentChatId = null;
        chatMessages.innerHTML = '';
      }
    } else {
      loadChats();
    }
  }
  hideContextMenu();
}

// ========================================
// INIZIALIZZAZIONE
// ========================================

// Se non ci sono chat, creane una nuova
if (chats.length === 0) {
  createNewChat();
} else {
  selectChat(chats[0].id); // Seleziona la prima chat esistente
}