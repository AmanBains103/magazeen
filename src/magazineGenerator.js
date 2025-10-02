import EPUBMagazineGenerator from './epub_generator.js';

export class MagazineGenerator {
    constructor(contentManager, articleGenerator) {
        this.contentManager = contentManager;
        this.articleGenerator = articleGenerator;
    }

    generateMagazine() {
        console.log('Generating magazine...');

        // Auto-generate articles from collected content
        this.articleGenerator.generateInterestArticle();
        this.articleGenerator.generateChatHighlightsArticle();

        const generator = new EPUBMagazineGenerator();

        // Initialize with metadata
        generator.initializeEPUB(
            this.contentManager.content.metadata.title,
            this.contentManager.content.metadata.author,
            this.contentManager.content.metadata.description
        );

        // Add all articles
        this.contentManager.content.articles.forEach(article => {
            generator.addArticle(
                article.title,
                article.content,
                article.author,
                article.category
            );
        });

        // Add selected Claude chats as sections
        const selectedChats = this.contentManager.getSelectedChats();
        selectedChats.forEach(chat => {
            const chatContent = this.formatChatForEPUB(chat);
            generator.addArticle(
                chat.title,
                chatContent,
                'Claude AI',
                'Conversation'
            );
        });

        // Generate the EPUB file
        const date = new Date();
        const outputPath = `./out/magazine-${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}.epub`;

        return generator.generateEPUB(outputPath);
    }

    formatChatForEPUB(chat) {
        let content = '<div class="chat-conversation">\n';
        
        // Add chat metadata
        content += `<div class="chat-metadata">
            <p><strong>Date:</strong> ${new Date(chat.dateAdded).toLocaleDateString()}</p>
            <p><strong>Messages:</strong> ${chat.conversation.length}</p>
        </div>\n`;

        // Add conversation messages
        chat.conversation.forEach((message, index) => {
            const senderClass = message.sender === 'human' ? 'human-message' : 'assistant-message';
            const senderLabel = message.sender === 'human' ? 'You' : 'Claude';
            
            content += `<div class="message ${senderClass}">
                <div class="message-header">
                    <strong>${senderLabel}:</strong>
                    ${message.timestamp ? `<span class="timestamp">${new Date(message.timestamp).toLocaleString()}</span>` : ''}
                </div>
                <div class="message-content">
                    ${this.formatMessageText(message.text)}
                </div>
            </div>\n`;
        });

        content += '</div>';
        
        // Add insights if available
        if (chat.insights && chat.insights.trim()) {
            content += `\n<div class="chat-insights">
                <h2>Key Insights</h2>
                <div class="insights-content">
                    ${this.formatMessageText(chat.insights)}
                </div>
            </div>`;
        }

        return content;
    }

    formatMessageText(text) {
        // Basic text formatting for EPUB
        // Convert line breaks to paragraphs
        const paragraphs = text.split('\n\n').filter(p => p.trim());
        return paragraphs.map(p => `<p>${this.escapeHtml(p.replace(/\n/g, '<br/>'))}</p>`).join('\n');
    }

    escapeHtml(text) {
        const div = { innerHTML: '', textContent: text };
        return div.innerHTML || text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }
}
