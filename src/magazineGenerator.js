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
            const chatContent = this.formatChatForEpub(chat);
            generator.addArticle(
                chat.title,
                chatContent,
                'Claude AI',
                'Conversations'
            );
        });

        // Generate the EPUB file
        const date = new Date();
        const outputPath = `./out/magazine-${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}.epub`;

        return generator.generateEPUB(outputPath);
    }

    formatChatForEpub(chat) {
        let content = '<div class="chat-conversation">\n';
        
        // Add chat metadata
        content += `<div class="chat-metadata">\n`;
        content += `<p><strong>Date:</strong> ${new Date(chat.dateAdded).toLocaleDateString()}</p>\n`;
        content += `<p><strong>Messages:</strong> ${chat.conversation.length}</p>\n`;
        if (chat.insights) {
            content += `<p><strong>Key Insights:</strong> ${chat.insights}</p>\n`;
        }
        content += `</div>\n\n`;

        // Format conversation messages
        chat.conversation.forEach((message, index) => {
            const senderClass = message.sender === 'human' ? 'human-message' : 'assistant-message';
            const senderLabel = message.sender === 'human' ? 'You' : 'Claude';
            
            content += `<div class="message ${senderClass}">\n`;
            content += `<div class="message-header">\n`;
            content += `<strong class="sender">${senderLabel}</strong>\n`;
            if (message.timestamp) {
                content += `<span class="timestamp">${new Date(message.timestamp).toLocaleString()}</span>\n`;
            }
            content += `</div>\n`;
            content += `<div class="message-content">\n`;
            
            // Format message text with basic HTML conversion
            const formattedText = this.formatMessageText(message.text);
            content += formattedText;
            
            content += `</div>\n`;
            content += `</div>\n\n`;
        });

        content += '</div>';
        return content;
    }

    formatMessageText(text) {
        // Basic text formatting for better epub display
        let formatted = text
            // Convert line breaks to paragraphs
            .split('\n\n')
            .map(paragraph => paragraph.trim())
            .filter(paragraph => paragraph.length > 0)
            .map(paragraph => `<p>${paragraph.replace(/\n/g, '<br/>')}</p>`)
            .join('\n');

        // Handle code blocks (basic detection)
        formatted = formatted.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
        
        // Handle inline code
        formatted = formatted.replace(/`([^`]+)`/g, '<code>$1</code>');
        
        // Handle bold text
        formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        
        // Handle italic text
        formatted = formatted.replace(/\*(.*?)\*/g, '<em>$1</em>');

        return formatted || '<p>No content</p>';
    }
}
