document.getElementById('convertBtn').addEventListener('click', async () => {
  const statusEl = document.getElementById('status');
  statusEl.style.display = 'block';
  statusEl.className = '';
  statusEl.textContent = '正在提取内容...';

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab.url.includes('yahboom.com')) {
      throw new Error('请在 yahboom.com 网站上使用此扩展');
    }

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      func: extractContent
    });

    // 查找包含内容的结果
    let content = null;
    let title = 'document';
    let baseUrl = '';
    
    for (const result of results) {
      if (result.result && result.result.content) {
        content = result.result.content;
        title = result.result.title || title;
        baseUrl = result.result.baseUrl || '';
        break;
      }
    }

    if (!content) {
      throw new Error('未找到内容，请确保页面已完全加载');
    }

    // 转换为Markdown
    const markdown = htmlToMarkdown(content, baseUrl);
    
    // 下载文件
    downloadMarkdown(markdown, title);
    
    statusEl.className = 'success';
    statusEl.textContent = '✓ 转换成功！文件已下载';
  } catch (error) {
    statusEl.className = 'error';
    statusEl.textContent = '✗ ' + error.message;
  }
});

function extractContent() {
  // 查找 typora 导出的内容区域
  const writeDiv = document.querySelector('#write') || 
                   document.querySelector('div.write') ||
                   document.querySelector('.typora-export #write');
  
  if (!writeDiv) {
    return null;
  }

  // 获取标题
  const h1 = writeDiv.querySelector('h1, h2');
  const title = h1 ? h1.textContent.trim() : document.title;

  // 获取基础URL用于处理相对路径的图片
  const baseUrl = window.location.href.substring(0, window.location.href.lastIndexOf('/') + 1);

  return {
    content: writeDiv.innerHTML,
    title: title,
    baseUrl: baseUrl
  };
}

let imageBaseUrl = '';

function htmlToMarkdown(html, baseUrl) {
  imageBaseUrl = baseUrl;
  // 创建临时DOM解析HTML
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  
  return convertNode(doc.body);
}

function convertNode(node) {
  let result = '';
  
  for (const child of node.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) {
      result += child.textContent;
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      result += convertElement(child);
    }
  }
  
  return result;
}

function convertElement(el) {
  const tag = el.tagName.toLowerCase();
  
  switch (tag) {
    case 'h1':
      return `# ${getTextContent(el)}\n\n`;
    case 'h2':
      return `## ${getTextContent(el)}\n\n`;
    case 'h3':
      return `### ${getTextContent(el)}\n\n`;
    case 'h4':
      return `#### ${getTextContent(el)}\n\n`;
    case 'h5':
      return `##### ${getTextContent(el)}\n\n`;
    case 'h6':
      return `###### ${getTextContent(el)}\n\n`;
    case 'p':
      return `${convertNode(el)}\n\n`;
    case 'br':
      return '\n';
    case 'strong':
    case 'b':
      return `**${convertNode(el)}**`;
    case 'em':
    case 'i':
      return `*${convertNode(el)}*`;
    case 'code':
      if (el.parentElement && el.parentElement.tagName.toLowerCase() === 'pre') {
        return el.textContent;
      }
      return `\`${el.textContent}\``;
    case 'pre':
      const codeEl = el.querySelector('code') || el;
      const lang = el.getAttribute('lang') || 
                   codeEl.className.match(/language-(\w+)/)?.[1] || 
                   el.className.match(/lang-(\w+)/)?.[1] || '';
      const codeText = codeEl.textContent.trim();
      return `\`\`\`${lang}\n${codeText}\n\`\`\`\n\n`;
    case 'a':
      const href = el.getAttribute('href') || '';
      const text = convertNode(el);
      if (href && !href.startsWith('#')) {
        return `[${text}](${href})`;
      }
      return text;
    case 'img':
      let src = el.getAttribute('src') || '';
      const alt = el.getAttribute('alt') || '';
      // 将相对路径转换为完整URL
      if (src && !src.startsWith('http') && !src.startsWith('data:')) {
        src = imageBaseUrl + src;
      }
      return `![${alt}](${src})\n\n`;
    case 'ul':
      return convertList(el, false) + '\n';
    case 'ol':
      return convertList(el, true) + '\n';
    case 'li':
      return convertNode(el);
    case 'blockquote':
      const lines = convertNode(el).trim().split('\n');
      return lines.map(line => `> ${line}`).join('\n') + '\n\n';
    case 'table':
      return convertTable(el) + '\n\n';
    case 'hr':
      return '---\n\n';
    case 'span':
      return convertNode(el);
    case 'div':
      // 处理 CodeMirror 代码块
      if (el.classList.contains('CodeMirror') || el.classList.contains('CodeMirror-code')) {
        return '';  // 跳过，由 pre 处理
      }
      return convertNode(el);
    default:
      return convertNode(el);
  }
}

function getTextContent(el) {
  return el.textContent.trim();
}

function convertList(ul, ordered) {
  let result = '';
  let index = 1;
  
  for (const li of ul.children) {
    if (li.tagName.toLowerCase() === 'li') {
      const prefix = ordered ? `${index}. ` : '- ';
      const content = convertNode(li).trim();
      result += `${prefix}${content}\n`;
      index++;
    }
  }
  
  return result;
}

function convertTable(table) {
  const rows = table.querySelectorAll('tr');
  if (rows.length === 0) return '';
  
  let result = '';
  let isHeader = true;
  
  for (const row of rows) {
    const cells = row.querySelectorAll('th, td');
    const cellContents = Array.from(cells).map(cell => convertNode(cell).trim());
    result += '| ' + cellContents.join(' | ') + ' |\n';
    
    if (isHeader) {
      result += '| ' + cellContents.map(() => '---').join(' | ') + ' |\n';
      isHeader = false;
    }
  }
  
  return result;
}

function downloadMarkdown(content, filename) {
  // 清理文件名
  const safeName = filename.replace(/[<>:"/\\|?*]/g, '_').substring(0, 100);
  
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}.md`;
  a.click();
  
  URL.revokeObjectURL(url);
}
