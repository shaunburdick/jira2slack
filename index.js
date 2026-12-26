'use strict';

/**
 * Identify a code-like opening tag at a given position, if one starts there
 *
 * @param {string} text The text to inspect
 * @param {number} start Index of a `{` character in the text
 * @return {?Object} The closing tag, language, and content start, or null
 */
function openingTagAt (text, start) {
    if (text.startsWith('{code:', start)) {
        const languageStart = start + '{code:'.length;
        let languageEnd = languageStart;
        while (languageEnd < text.length && text.charAt(languageEnd) >= 'a' && text.charAt(languageEnd) <= 'z') {
            languageEnd++;
        }
        if (languageEnd === languageStart || text.charAt(languageEnd) !== '}') {
            return null;
        }
        return {
            contentStart: languageEnd + 1,
            closeTag: '{code}',
            language: text.slice(languageStart, languageEnd),
        };
    }
    if (text.startsWith('{code}', start)) {
        return { contentStart: start + '{code}'.length, closeTag: '{code}', language: '' };
    }
    if (text.startsWith('{noformat}', start)) {
        return { contentStart: start + '{noformat}'.length, closeTag: '{noformat}', language: '' };
    }
    if (text.startsWith('{quote}', start)) {
        return { contentStart: start + '{quote}'.length, closeTag: '{quote}', language: '' };
    }
    return null;
}

/**
 * Replace paired code, noformat, and quote blocks with placeholders so
 * their contents stay literal through the conversion chain
 *
 * @param {string} text The text to inspect
 * @param {string} placeholder Unique placeholder prefix for each block
 * @param {string} sentinel Non-word character wrapping each placeholder
 * @return {Object} The stripped text and the fenced blocks, in order
 */
function extractPairedBlocks (text, placeholder, sentinel) {
    const blocks = [];
    let stripped = '';
    let cursor = 0;
    while (cursor < text.length) {
        const brace = text.indexOf('{', cursor);
        if (brace === -1) {
            stripped += text.slice(cursor);
            break;
        }
        const opening = openingTagAt(text, brace);
        if (!opening) {
            stripped += text.slice(cursor, brace + 1);
            cursor = brace + 1;
            continue;
        }
        const closeStart = text.indexOf(opening.closeTag, opening.contentStart);
        if (closeStart === -1) {
            stripped += text.slice(cursor, opening.contentStart);
            cursor = opening.contentStart;
            continue;
        }
        stripped += text.slice(cursor, brace);
        blocks.push(`\`\`\`${opening.language}${text.slice(opening.contentStart, closeStart)}\`\`\``);
        stripped += `${placeholder}${blocks.length - 1}Z${sentinel}`;
        cursor = closeStart + opening.closeTag.length;
    }
    return { blocks, stripped };
}

/**
 * Convert JIRA markdown to Slack markdown
 *
 * @param {string} jiraMD The JIRA markdown
 * @return {string} The Slack markdown
 */
function toSlack (jiraMD) {
    let depths = [];
    let lastDepth = 0;

    // The placeholder token is wrapped in a non-word sentinel so a dash
    // abutting a block still counts as a strikethrough boundary, and is
    // lengthened until the wrapped token cannot collide with the input;
    // paired blocks are restored after the chain below.
    const sentinel = '\u{1}';
    let placeholder = `${sentinel}JIRA2SLACKCODEBLOCK`;
    while (jiraMD.includes(placeholder)) {
        placeholder += 'X';
    }
    const extracted = extractPairedBlocks(jiraMD, placeholder, sentinel);
    const codeBlocks = extracted.blocks;

    let result = extracted.stripped
        // Quotes
        .replace(/\{quote\}/g, '```')

        // Stolen from: https://github.com/kylefarris/J2M
        // Un-ordered Lists
        .replace(/^[ \t]*(\*+)\s+/gm, (match, stars) => `${Array(stars.length).join('  ')}• `)
        .replace(/^-\s+/gm, () => '• ')

        // Ordered lists
        .replace(/^[ \t]*(#+)\s+/gm, (match, nums) => {
            const curDepth = nums.length - 1;
            if (curDepth === lastDepth) {
                depths[curDepth] = depths[curDepth] !== undefined ? depths[curDepth] + 1 : 1;
            } else if (curDepth > lastDepth) {
                depths[curDepth] = 1;
            } else {
                depths = depths.slice(0, curDepth + 1);
                depths[curDepth]++;
            }

            lastDepth = curDepth;
            return `${Array(curDepth + 1).join('  ')}${depths[curDepth]}. `;
        })

        // Headers 1-6
        .replace(/^h([0-6])\.(\s*)(.*)$/gm,
            (match, level, spacing, content) => `\n${spacing}*${content}*\n`)

        // Bold
        .replace(/\*(\s*)(\S.*?\S)(\s*)\*/g, '$1*$2*$3')

        // Italic
        .replace(/_(\s*)(\S.*?\S)(\s*)_/g, '$1_$2_$3')

        // Monospaced text
        .replace(/\{\{(.+?)\}\}/g, '`$1`')

        // Citations
        .replace(/\?\?([^??]+)\?\?/g, '_-- $1_')

        // Superscript
        .replace(/\^([^^]*)\^/g, '^$1')

        // Subscript
        .replace(/~([^~]*)~/g, '_$1')

        // Pre-formatted text
        .replace(/{noformat}/g, '```')

        // Named Links
        .replace(/\[([^[\]|]+?)\|([^[\]|]+?)\]/g, '<$2|$1>')

        // Un-named Links
        .replace(/\[([^|{}\\^~[\]\s"`]+\.[^|{}\\^~[\]\s"`]+)\]/g, '<$1>')

        // Smart Links
        .replace(/\[([^[\]|]+?)\|([^[\]|]+?)\|(smart-link)\]/g, '<$1>')

        // Strikethrough
        .replace(/(([^\w-])-|(^)-)( *)(\S.*?\S)( *)(-([^\w-])|-($))/gm, '$2$3$4~$5~$6$8')

        // Code Block
        .replace(/(?:\{code\}|\{code:([a-z]+)\})([^]*)\{code\}/gm, '```$1$2```')

        // Single Paragraph Blockquote
        .replace(/^bq\.\s+/gm, '> ')

        // Remove color: unsupported in md
        .replace(/\{color:[^}]+\}([^]*?)\{color\}/gm, '$1')

        // panel into table
        .replace(/\{panel:title=([^}]*)\}\n?([^]*?)\n?\{panel\}/gm, '\n| $1 |\n| --- |\n| $2 |')

        // table header
        .replace(/^[ \t]*(\|\|.*\|\|)[ \t]*$/gm, (match, headers) => {
            const singleBarred = headers.replace(/\|\|/g, '|');
            return `\n${singleBarred}\n${singleBarred.replace(/\|[^|]+/g, '| --- ')}`;
        })

        // remove leading-space of table headers and rows
        .replace(/^[ \t]*\|/gm, '|');

    for (let index = codeBlocks.length - 1; index >= 0; index--) {
        result = result.split(`${placeholder}${index}Z${sentinel}`).join(codeBlocks[index]);
    }

    return result;
}

/**
 * Convert Slack markdown to JIRA markdown
 *
 * @param {string} slackMD The Slack markdown
 * @return {string} The JIRA markdown
 */
function toJira (slackMD) {
    return slackMD
        // Quotes
        .replace(/```/g, '{code}')

        // Stolen from: https://github.com/kylefarris/J2M
        // Un-ordered Lists
        .replace(/^( *)• /gm, (match, spaces) => `*${Array((spaces.length / 2) + 1).join('*')} `)

        // Ordered lists
        .replace(/^( *)\d\.\s+/gm, (match, depth) => `#${Array((depth.length / 2) + 1).join('#')} `)

        // Headers 1-6
        .replace(/^\n?( *)\*([^*]+)\*\n/g,
            (match, level, content) => `h${level.length}. ${content}`)

        // Monospaced text
        .replace(/`([^`]+)`/g, '{{$1}}')

        // Citations
        .replace(/_-- ([^(_)]+)_/g, '??$1??')

        // Strikethrough
        .replace(/((\W)~|(^)~)(\S.*?\S)(~(\W)|~($))/gm, '$2-$4-$6')

        // Un-named Links
        .replace(/<([^|]+)>/g, '[$1]')

        // Named Links
        .replace(/<(.+)\|(.+?)>/g, '[$2|$1]')

        // Single Paragraph Blockquote
        .replace(/^> /gm, 'bq. ')

        // panel into table
        .replace(/\{panel:title=([^}]*)\}\n?([^]*?)\n?\{panel\}/gm, '\n| $1 |\n| --- |\n| $2 |')

        // table header
        .replace(/^[ \t]*(\|\|.*\|\|)[ \t]*$/gm, (match, headers) => {
            const singleBarred = headers.replace(/\|\|/g, '|');
            return `\n${singleBarred}\n${singleBarred.replace(/\|[^|]+/g, '| --- ')}`;
        })

        // remove leading-space of table headers and rows
        .replace(/^[ \t]*\|/gm, '|');
}

module.exports = {
    toSlack,
    toJira
};
