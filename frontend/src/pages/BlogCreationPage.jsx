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

    const handleCreateBlog = () => {
        // TODO: 백엔드 API 연동
        // POST /blog/create
        console.log('Creating blog...', { repositoryName, blogTemplate, blogTitle });
    };

    return (
        <>
            <FloatingBackButton />
            <div className="h-screen bg-gray-50 flex overflow-hidden">
                <BlogCreationSettings
                    repositoryName={repositoryName}
                    setRepositoryName={setRepositoryName}
                    blogTemplate={blogTemplate}
                    setBlogTemplate={setBlogTemplate}
                    themeHue={themeHue}
                    setThemeHue={setThemeHue}
                    themeColor={themeColor}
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
                    blogExists={blogExists}
                    onCreateBlog={handleCreateBlog}
                />
            </div>
        </>
    );
}
