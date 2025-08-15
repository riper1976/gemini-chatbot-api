const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

form.addEventListener('submit', async function(e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  // Add user message to chat box
  appendMessage('user', userMessage);
  input.value = '';

  // Create a temporary thinking message with a unique ID
  const thinkingMessageId = 'thinking-' + Date.now();
  appendMessage('bot', 'Thinking...', thinkingMessageId);

  try {
    // Send message to backend
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: userMessage }]
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Server error:', response.status, errorText);
      throw new Error(`Server responded with status: ${response.status}`);
    }

    const data = await response.json();
    
    // Replace thinking message with actual response
    if (data.result) {
      replaceMessage(thinkingMessageId, data.result, 'success');
    } else {
      console.warn('No result in response:', data);
      replaceMessage(thinkingMessageId, '**Sorry, no response received.**\n\nPlease try again or contact support if the issue persists.', 'error');
    }
  } catch (error) {
    console.error('Error:', error);
    replaceMessage(
      thinkingMessageId, 
      `**Error: Failed to get response**\n\n${error.message}\n\nPlease try again or check your connection.`, 
      'error'
    );
  }
});

function formatTimestamp() {
  const now = new Date();
  const hours = now.getHours().toString().padStart(2, '0');
  const minutes = now.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
}

function appendMessage(sender, text, id = null) {
  // Create message container
  const messageContainer = document.createElement('div');
  messageContainer.classList.add('message-container');
  messageContainer.classList.add(sender === 'user' ? 'user-container' : 'bot-container');
  
  // Create message element
  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  if (id) msg.id = id;
  
  // Create header with avatar and timestamp
  const header = document.createElement('div');
  header.classList.add('message-header');
  
  // Add avatar
  const avatar = document.createElement('div');
  avatar.classList.add('avatar');
  avatar.innerHTML = sender === 'user' 
    ? '<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M12,4A4,4 0 0,1 16,8A4,4 0 0,1 12,12A4,4 0 0,1 8,8A4,4 0 0,1 12,4M12,14C16.42,14 20,15.79 20,18V20H4V18C4,15.79 7.58,14 12,14Z"></path></svg>'
    : '<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M12,2A2,2 0 0,1 14,4C14,4.74 13.6,5.39 13,5.73V7H14A7,7 0 0,1 21,14H22A1,1 0 0,1 23,15V18A1,1 0 0,1 22,19H21V20A2,2 0 0,1 19,22H5A2,2 0 0,1 3,20V19H2A1,1 0 0,1 1,18V15A1,1 0 0,1 2,14H3A7,7 0 0,1 10,7H11V5.73C10.4,5.39 10,4.74 10,4A2,2 0 0,1 12,2M7.5,13A2.5,2.5 0 0,0 5,15.5A2.5,2.5 0 0,0 7.5,18A2.5,2.5 0 0,0 10,15.5A2.5,2.5 0 0,0 7.5,13M16.5,13A2.5,2.5 0 0,0 14,15.5A2.5,2.5 0 0,0 16.5,18A2.5,2.5 0 0,0 19,15.5A2.5,2.5 0 0,0 16.5,13Z"></path></svg>';
  
  // Add timestamp
  const timestamp = document.createElement('span');
  timestamp.classList.add('timestamp');
  timestamp.textContent = formatTimestamp();
  
  // Add sender name
  const senderName = document.createElement('span');
  senderName.classList.add('sender-name');
  senderName.textContent = sender === 'user' ? 'You' : 'Gemini AI';
  
  // Assemble header - for user place timestamp first, for bot place avatar first
  if (sender === 'user') {
    header.appendChild(timestamp);
    header.appendChild(senderName);
    header.appendChild(avatar);
  } else {
    header.appendChild(avatar);
    header.appendChild(senderName);
    header.appendChild(timestamp);
  }
  
  // Create content
  const content = document.createElement('div');
  content.classList.add('message-content');
  
  // For "Thinking..." message, add loading animation
  if (text === 'Thinking...') {
    content.innerHTML = `
      <div class="thinking">
        <span class="dot"></span>
        <span class="dot"></span>
        <span class="dot"></span>
      </div>
    `;
  } else {
    // Format text with enhanced formatting
    const formattedText = formatText(text);
    content.innerHTML = formattedText;
  }
  
  // Assemble message
  msg.appendChild(header);
  msg.appendChild(content);
  messageContainer.appendChild(msg);
  
  // Add to chat box with fade-in animation
  messageContainer.style.opacity = '0';
  chatBox.appendChild(messageContainer);
  
  // Force reflow for animation
  void messageContainer.offsetWidth;
  messageContainer.style.opacity = '1';
  messageContainer.style.transform = 'translateY(0)';
  
  // Scroll to bottom
  chatBox.scrollTop = chatBox.scrollHeight;
  
  return msg;
}

// Advanced text formatting function
function formatText(text) {
  if (!text) return '';
  
  // Process code blocks with syntax highlighting
  text = text.replace(/```([a-z]*)\n([\s\S]*?)\n```/g, (match, language, code) => {
    const languageClass = language ? ` class="language-${language}"` : '';
    return `<pre class="code-block"><code${languageClass}>${escapeHtml(code)}</code></pre>`;
  });
  
  // Process inline code
  text = text.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
  
  // Process bullet points and numbered lists
  text = text.replace(/^(\s*)-\s(.+)$/gm, '<li class="bullet">$2</li>')
             .replace(/^(\s*)\d+\.\s(.+)$/gm, '<li class="numbered">$2</li>')
             .replace(/<\/li>\n<li class="bullet">/g, '</li><li class="bullet">')
             .replace(/<\/li>\n<li class="numbered">/g, '</li><li class="numbered">');
  
  // Wrap bullet points in unordered list
  text = text.replace(/(<li class="bullet">.*<\/li>)/gs, '<ul>$1</ul>');
  
  // Wrap numbered points in ordered list
  text = text.replace(/(<li class="numbered">.*<\/li>)/gs, '<ol>$1</ol>');
  
  // Process bold text
  text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  
  // Process italic text
  text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');
  
  // Process headings (h1, h2, h3)
  text = text.replace(/^### (.*?)$/gm, '<h3>$1</h3>')
             .replace(/^## (.*?)$/gm, '<h2>$1</h2>')
             .replace(/^# (.*?)$/gm, '<h1>$1</h1>');
             
  // Process horizontal rule
  text = text.replace(/^---$/gm, '<hr>');
  
  // Process hyperlinks [title](url)
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>');
  
  // Process URLs not already processed by the above
  text = text.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank">$1</a>');
  
  // Process blockquotes
  text = text.replace(/^>\s(.+)$/gm, '<blockquote>$1</blockquote>');
  
  // Process tables
  let tableRegex = /\|(.+)\|\n\|([-:]+\|)+\n((\|.+\|\n)+)/g;
  text = text.replace(tableRegex, (match) => {
    // Process table headers
    const lines = match.split('\n');
    let tableHtml = '<table class="md-table"><thead><tr>';
    
    // Process header row
    const headers = lines[0].split('|').filter(cell => cell.trim() !== '');
    headers.forEach(header => {
      tableHtml += `<th>${header.trim()}</th>`;
    });
    
    tableHtml += '</tr></thead><tbody>';
    
    // Process content rows (start from line 2, skip header and separator)
    for (let i = 2; i < lines.length; i++) {
      if (lines[i].trim() === '') continue;
      
      tableHtml += '<tr>';
      const cells = lines[i].split('|').filter(cell => cell.trim() !== '');
      cells.forEach(cell => {
        tableHtml += `<td>${cell.trim()}</td>`;
      });
      tableHtml += '</tr>';
    }
    
    tableHtml += '</tbody></table>';
    return tableHtml;
  });
  
  // Process paragraphs (double line breaks)
  text = text.replace(/\n\n/g, '</p><p>');
  
  // Process single line breaks
  text = text.replace(/\n/g, '<br>');
  
  // Wrap in paragraph if not already
  if (!text.startsWith('<')) {
    text = `<p>${text}</p>`;
  }
  
  // Fix any issues with consecutive paragraphs
  text = text.replace(/<\/p><p><\/p><p>/g, '</p><p>');
  
  return text;
}

// Helper function to escape HTML
function escapeHtml(unsafe) {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function replaceMessage(messageId, newText, type = 'normal') {
  const messageElement = document.getElementById(messageId);
  if (messageElement) {
    // Find the content div within the message
    const contentDiv = messageElement.querySelector('.message-content');
    if (contentDiv) {
      // Format text with enhanced formatting
      const formattedText = formatText(newText);
      
      contentDiv.innerHTML = formattedText;
      
      // Remove existing status classes
      messageElement.classList.remove('message-error', 'message-success', 'message-warning');
      
      // Add type-specific class if provided
      if (type === 'error') {
        messageElement.classList.add('message-error');
      } else if (type === 'success') {
        messageElement.classList.add('message-success');
      } else if (type === 'warning') {
        messageElement.classList.add('message-warning');
      }
      
      // Add subtle highlight animation
      messageElement.classList.add('highlight');
      setTimeout(() => {
        messageElement.classList.remove('highlight');
      }, 1000);
    }
    chatBox.scrollTop = chatBox.scrollHeight;
  }
}
