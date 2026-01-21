import { useState } from 'react';
import BlogCreationSettings from '../components/blog/BlogCreationSettings';
import BlogPreview from '../components/blog/BlogPreview';
import FloatingBackButton from '../components/FloatingBackButton';

export default function BlogCreationPage() {
    const [repositoryName, setRepositoryName] = useState('');
    const [blogTemplate, setBlogTemplate] = useState('tech');
    const [themeHue, setThemeHue] = useState(217);
    const [blogTitle, setBlogTitle] = useState('');
    const [blogDescription, setBlogDescription] = useState('');
    const [email, setEmail] = useState('');
    const [nickname, setNickname] = useState('');
    const [blogExists, setBlogExists] = useState(true); // TODO: API로 확인

    const themeColor = `hsl(${themeHue}, 70%, 50%)`;

    return (
        <>
            <FloatingBackButton />
            <div className="h-screen bg-gray-50 flex overflow-hidden">
                <BlogCreationSettings
                    repositoryName={repositoryName}
                    setRepositoryName={setRepositoryName}
                    blogTemplate={blogTemplate}
                    setBlogTemplate={setBlogTemplate}
                    nickname={nickname}
                    setNickname={setNickname}
                    blogTitle={blogTitle}
                    setBlogTitle={setBlogTitle}
                    blogDescription={blogDescription}
                    setBlogDescription={setBlogDescription}
                    email={email}
                    setEmail={setEmail}
                />

                <BlogPreview
                    blogTitle={blogTitle}
                    blogDescription={blogDescription}
                    themeColor={themeColor}
                    themeHue={themeHue}
                    setThemeHue={setThemeHue}
                    blogExists={blogExists}
                    onCreateBlog={() => console.log('Creating blog...')}
                />
            </div>
        </>
    );
}
