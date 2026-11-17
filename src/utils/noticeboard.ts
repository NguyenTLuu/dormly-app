export function announcementInput(
    title: string,
    content: string,
    priority: string,
    author: string
) {
    if (!title.trim() || !content.trim())
        throw new Error('Enter a title and announcement content.');
    if (title.trim().length > 500)
        throw new Error('The title must be 500 characters or fewer.');
    if (!['NORMAL', 'IMPORTANT', 'EMERGENCY'].includes(priority))
        throw new Error('Choose a valid priority.');
    if (!author.trim())
        throw new Error(
            'Your account name is unavailable. Please sign in again.'
        );
    return {
        title: title.trim(),
        content: content.trim(),
        priority,
        author: author.trim().slice(0, 200),
    };
}
