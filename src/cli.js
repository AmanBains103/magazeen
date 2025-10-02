import readline from 'readline';
import { ContentManager } from './contentManager.js';
import { ArticleGenerator } from './articleGenerator.js';
import { MagazineGenerator } from './magazineGenerator.js';
import { createTemplate } from './templateManager.js';
import { resolve } from 'path';
import { fileURLToPath } from 'url';

const contentManager = new ContentManager();
const articleGenerator = new ArticleGenerator(contentManager);
const magazineGenerator = new MagazineGenerator(contentManager, articleGenerator);

// Interactive CLI interface
export function startInteractiveSession() {
    console.log('\n=== Personal Magazine Content Collector ===');
    console.log('What would you like to do?');
    console.log('1. Add an article');
    console.log('2. Add an interest');
    console.log('3. Add a chat highlight');
    console.log('4. Select Claude chats for magazine');
    console.log('5. Generate magazine');
    console.log('6. View current content');
    console.log('7. Exit');

    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    rl.question('\nEnter your choice (1-7): ', (choice) => {
        switch(choice) {
            case '1':
                promptForArticle(rl);
                break;
            case '2':
                promptForInterest(rl);
                break;
            case '3':
                promptForChatHighlight(rl);
                break;
            case '4':
                showChatSelection(rl);
                break;
            case '5':
                magazineGenerator.generateMagazine()
                    .then(path => {
                        console.log(`\nMagazine generated: ${path}`);
                        rl.close();
                    })
                    .catch(error => {
                        console.error('Error generating magazine:', error);
                        rl.close();
                    });
                break;
            case '6':
                showCurrentContent();
                rl.close();
                break;
            case '7':
            default:
                rl.close();
                break;
        }
    });
}

function promptForArticle(rl) {
    rl.question('Article title: ', (title) => {
        rl.question('Category: ', (category) => {
            rl.question('Author (optional): ', (author) => {
                console.log('Enter article content (type "END" on a new line to finish):');
                let content = '';
                const collectContent = () => {
                    rl.question('', (line) => {
                        if (line.trim() === 'END') {
                            contentManager.addArticle(title, content, category || 'General', author || null);
                            console.log('Article added successfully!');
                            rl.close();
                        } else {
                            content += line + '\n';
                            collectContent();
                        }
                    });
                };
                collectContent();
            });
        });
    });
}

function promptForInterest(rl) {
    rl.question('Interest/Topic: ', (topic) => {
        rl.question('Description: ', (description) => {
            rl.question('Priority (low/medium/high): ', (priority) => {
                contentManager.addInterest(topic, description, priority || 'medium');
                console.log('Interest added successfully!');
                rl.close();
            });
        });
    });
}

function promptForChatHighlight(rl) {
    rl.question('Highlight title: ', (title) => {
        rl.question('Category: ', (category) => {
            console.log('Enter conversation excerpt (type "END" on a new line to finish):');
            let conversation = '';
            const collectConversation = () => {
                rl.question('', (line) => {
                    if (line.trim() === 'END') {
                        rl.question('Key insights: ', (insights) => {
                            contentManager.addChatHighlight(title, conversation, insights, category || 'General');
                            console.log('Chat highlight added successfully!');
                            rl.close();
                        });
                    } else {
                        conversation += line + '\n';
                        collectConversation();
                    }
                });
            };
            collectConversation();
        });
    });
}

function showChatSelection(rl) {
    const chats = contentManager.content.claudeChats;
    
    if (chats.length === 0) {
        console.log('\nNo Claude chats available. Import some chats first.');
        rl.close();
        return;
    }

    let currentPage = 0;
    const chatsPerPage = 5;
    
    function showPage() {
        const startIndex = currentPage * chatsPerPage;
        const endIndex = Math.min(startIndex + chatsPerPage, chats.length);
        const pageChats = chats.slice(startIndex, endIndex);
        
        console.log('\n=== Claude Chat Selection ===');
        console.log(`Page ${currentPage + 1} of ${Math.ceil(chats.length / chatsPerPage)} (${contentManager.getSelectedChats().length} selected)`);
        console.log('');
        
        pageChats.forEach((chat, index) => {
            const globalIndex = startIndex + index;
            const status = chat.selected ? '[✓]' : '[ ]';
            const preview = chat.conversation.length > 0 ? 
                chat.conversation[0].text.substring(0, 60) + '...' : 
                'No messages';
            console.log(`${globalIndex + 1}. ${status} ${chat.title}`);
            console.log(`    ${preview}`);
            console.log(`    Messages: ${chat.conversation.length}, Date: ${new Date(chat.dateAdded).toLocaleDateString()}`);
            console.log('');
        });
        
        console.log('Commands:');
        console.log('  [number] - Toggle selection for chat');
        console.log('  n - Next page');
        console.log('  p - Previous page');
        console.log('  a - Select all chats');
        console.log('  d - Deselect all chats');
        console.log('  q - Quit to main menu');
        
        rl.question('\nEnter command: ', (input) => {
            handleChatSelectionInput(input.trim().toLowerCase(), rl, showPage);
        });
    }
    
    function handleChatSelectionInput(input, rl, showPage) {
        if (input === 'q') {
            rl.close();
            return;
        }
        
        if (input === 'n') {
            if ((currentPage + 1) * chatsPerPage < chats.length) {
                currentPage++;
            } else {
                console.log('Already on last page.');
            }
            showPage();
            return;
        }
        
        if (input === 'p') {
            if (currentPage > 0) {
                currentPage--;
            } else {
                console.log('Already on first page.');
            }
            showPage();
            return;
        }
        
        if (input === 'a') {
            contentManager.selectAllChats();
            console.log('All chats selected.');
            showPage();
            return;
        }
        
        if (input === 'd') {
            contentManager.deselectAllChats();
            console.log('All chats deselected.');
            showPage();
            return;
        }
        
        // Handle number input for toggling selection
        const chatNumber = parseInt(input);
        if (!isNaN(chatNumber) && chatNumber >= 1 && chatNumber <= chats.length) {
            const chat = chats[chatNumber - 1];
            const newStatus = contentManager.toggleChatSelection(chat.id);
            console.log(`Chat "${chat.title}" ${newStatus ? 'selected' : 'deselected'}.`);
            showPage();
            return;
        }
        
        console.log('Invalid command. Please try again.');
        showPage();
    }
    
    showPage();
}

function showCurrentContent() {
    console.log('\n=== Current Content ===');
    console.log(`Articles: ${contentManager.content.articles.length}`);
    console.log(`Interests: ${contentManager.content.interests.length}`);
    console.log(`Chat Highlights: ${contentManager.content.chatHighlights.length}`);
    console.log(`Claude Chats: ${contentManager.content.claudeChats.length} (${contentManager.getSelectedChats().length} selected)`);

    if (contentManager.content.articles.length > 0) {
        console.log('\nRecent Articles:');
        contentManager.content.articles.slice(-3).forEach(article => {
            console.log(`  - ${article.title} (${article.category}) - ${article.wordCount} words`);
        });
    }

    if (contentManager.content.interests.length > 0) {
        console.log('\nRecent Interests:');
        contentManager.content.interests.slice(-3).forEach(interest => {
            console.log(`  - ${interest.topic} (${interest.priority} priority)`);
        });
    }

    if (contentManager.content.claudeChats.length > 0) {
        console.log('\nSelected Claude Chats:');
        const selectedChats = contentManager.getSelectedChats();
        if (selectedChats.length > 0) {
            selectedChats.slice(0, 3).forEach(chat => {
                console.log(`  - ${chat.title} (${chat.conversation.length} messages)`);
            });
            if (selectedChats.length > 3) {
                console.log(`  ... and ${selectedChats.length - 3} more`);
            }
        } else {
            console.log('  No chats selected for magazine generation');
        }
    }
}

// Main CLI logic
export function runCli() {
    const thisFile = resolve(fileURLToPath(import.meta.url));
    const pathPassedToNode = resolve(process.argv[1]);

    if (thisFile.includes(pathPassedToNode) || pathPassedToNode.includes('content_collector.js')) { // Adjusted condition
        const args = process.argv.slice(2);

        if (args.includes('--template')) {
            createTemplate();
        } else if (args.includes('--generate')) {
            magazineGenerator.generateMagazine()
                .then(path => console.log(`Magazine generated: ${path}`))
                .catch(error => console.error('Error:', error));
        } else {
            startInteractiveSession();
        }
    }
}

runCli();
