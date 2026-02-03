import React, { useEffect } from 'react';
import useNotificationStore from '../../store/useNotificationStore';
import { animalNames } from '../../pages/DeveloperTest/developerTestData';

const EvolutionOverlay = () => {
    const { evolution, hideEvolution, setEvolutionStage } = useNotificationStore();
    const { show, resultCode, childImage, adultImage, animStage } = evolution;

    useEffect(() => {
        if (show) {
            setEvolutionStage('strange');
            const t1 = setTimeout(() => {
                setEvolutionStage('evolving');
                const t2 = setTimeout(() => {
                    setEvolutionStage('result');
                }, 1500);
                return () => clearTimeout(t2);
            }, 2500);
            return () => clearTimeout(t1);
        }
    }, [show, setEvolutionStage]);

    if (!show) return null;

    const animalName = animalNames[resultCode] || "동물";

    return (
        <div className="level-up-overlay">
            {/* Flash Effect during evolving stage */}
            {animStage === 'evolving' && (
                <div className="absolute inset-0 bg-white animate-flash z-[20002] pointer-events-none"></div>
            )}

            <div className="level-up-content relative z-[20001] max-w-2xl w-full px-6">
                {/* Strange Stage */}
                {animStage === 'strange' && (
                    <div className="space-y-8">
                        <div className="space-y-4">
                            <h2 className="text-4xl md:text-5xl font-black text-red-500 italic drop-shadow-[0_0_15px_rgba(239,68,68,0.6)]" style={{ fontFamily: 'RoundedFixedsys' }}>
                                "어... 어라?!?"
                            </h2>
                            <p className="text-2xl font-bold text-white drop-shadow-md">
                                {animalName}(이)가 이상해요!!!
                            </p>
                        </div>
                        <div className="relative animate-shake">
                            <img src={childImage} alt="child" className="w-56 h-56 mx-auto object-contain opacity-90 filter drop-shadow-[0_0_20px_rgba(255,255,255,0.3)]" />
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-72 h-72 border-4 border-dashed border-red-400/50 rounded-full animate-spin-slow"></div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Evolving Stage */}
                {animStage === 'evolving' && (
                    <div className="space-y-8">
                        <h2 className="text-6xl font-black text-yellow-400 animate-pulse drop-shadow-[0_0_30px_rgba(251,191,36,0.8)]" style={{ fontFamily: 'RoundedFixedsys' }}>
                            EVOLVING...
                        </h2>
                        <div className="relative">
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                {[...Array(15)].map((_, i) => (
                                    <div
                                        key={i}
                                        className="level-up-star"
                                        style={{
                                            '--dx': `${(Math.random() - 0.5) * 600}px`,
                                            '--dy': `${(Math.random() - 0.5) * 600}px`,
                                            animationDelay: `${Math.random() * 0.5}s`,
                                            background: '#facc15'
                                        }}
                                    ></div>
                                ))}
                            </div>
                            <div className="w-64 h-64 mx-auto bg-yellow-400/20 rounded-full animate-ping"></div>
                        </div>
                    </div>
                )}

                {/* Result Stage */}
                {animStage === 'result' && (
                    <div className="space-y-10 animate-slide-up-fade">
                        <div className="space-y-4">
                            <h2 className="text-6xl md:text-7xl font-black text-yellow-400 drop-shadow-[0_0_25px_rgba(251,191,36,0.7)]" style={{ fontFamily: 'RoundedFixedsys' }}>
                                SUCCESS!
                            </h2>
                            <p className="text-3xl font-bold text-white drop-shadow-lg">
                                멋진 {animalName}(으)로 진화했어요! ✨
                            </p>
                        </div>

                        <div className="relative py-4">
                            <div className="absolute inset-0 flex items-center justify-center -z-10">
                                <div className="w-80 h-80 bg-yellow-400/20 rounded-full blur-[60px] animate-pulse"></div>
                            </div>
                            <img src={adultImage} alt="adult" className="w-72 h-72 mx-auto object-contain drop-shadow-[0_0_30px_rgba(251,191,36,0.5)] animate-bounce-slow" />
                        </div>

                        <button
                            onClick={hideEvolution}
                            className="px-16 py-5 bg-yellow-400 hover:bg-yellow-500 text-gray-900 font-black rounded-2xl transition-all shadow-[0_8px_0_0_#b45309] active:translate-y-1 active:shadow-none text-xl"
                            style={{ fontFamily: 'RoundedFixedsys' }}
                        >
                            확인
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default EvolutionOverlay;
