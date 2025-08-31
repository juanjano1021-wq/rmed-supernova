
import React, { useState, useEffect } from 'react';
import { WrenchScrewdriverIcon, BeakerIcon, ComputerDesktopIcon, FactoryIcon, UserGroupIcon, SparklesIcon, ArchiveBoxIcon, DocumentDuplicateIcon } from './IconComponents';

interface Card {
    id: number;
    Icon: React.FC<React.SVGProps<SVGSVGElement>>;
    isFlipped: boolean;
    isMatched: boolean;
}

const icons = [
    WrenchScrewdriverIcon, 
    BeakerIcon, 
    ComputerDesktopIcon, 
    FactoryIcon, 
    UserGroupIcon, 
    SparklesIcon,
    ArchiveBoxIcon,
    DocumentDuplicateIcon
];

const shuffleArray = (array: any[]) => {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
};

const generateCards = (): Card[] => {
    const cardIcons = [...icons, ...icons];
    const shuffledIcons = shuffleArray(cardIcons);
    return shuffledIcons.map((Icon, index) => ({
        id: index,
        Icon,
        isFlipped: false,
        isMatched: false
    }));
};

export const MemoryGame: React.FC = () => {
    const [cards, setCards] = useState<Card[]>(generateCards());
    const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
    const [isGameWon, setIsGameWon] = useState(false);

    useEffect(() => {
        if (flippedIndices.length === 2) {
            const [firstIndex, secondIndex] = flippedIndices;
            const firstCard = cards[firstIndex];
            const secondCard = cards[secondIndex];

            if (firstCard.Icon === secondCard.Icon) {
                // It's a match
                setCards(prevCards =>
                    prevCards.map(card =>
                        card.Icon === firstCard.Icon ? { ...card, isMatched: true } : card
                    )
                );
                setFlippedIndices([]);
            } else {
                // Not a match, flip back after a delay
                setTimeout(() => {
                    setCards(prevCards =>
                        prevCards.map((card, index) =>
                            index === firstIndex || index === secondIndex ? { ...card, isFlipped: false } : card
                        )
                    );
                    setFlippedIndices([]);
                }, 1000);
            }
        }
    }, [flippedIndices, cards]);

    useEffect(() => {
        const allMatched = cards.every(card => card.isMatched);
        if (allMatched && cards.length > 0) {
            setIsGameWon(true);
        }
    }, [cards]);

    const handleCardClick = (index: number) => {
        if (flippedIndices.length === 2 || cards[index].isFlipped || cards[index].isMatched) {
            return;
        }

        setCards(prevCards =>
            prevCards.map((card, i) => (i === index ? { ...card, isFlipped: true } : card))
        );
        setFlippedIndices([...flippedIndices, index]);
    };

    const handlePlayAgain = () => {
        setCards(generateCards());
        setFlippedIndices([]);
        setIsGameWon(false);
    };

    return (
        <div className="flex flex-col items-center">
            {isGameWon ? (
                <div className="text-center p-8">
                    <h3 className="text-2xl font-bold text-green-600">Glückwunsch!</h3>
                    <p className="mt-2 text-gray-600">Sie haben alle Paare gefunden.</p>
                    <button
                        onClick={handlePlayAgain}
                        className="mt-6 bg-brand-orange hover:bg-brand-orange-dark text-white font-bold py-2 px-6 rounded-md transition-colors"
                    >
                        Erneut spielen
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-4">
                    {cards.map((card, index) => (
                        <div key={card.id} onClick={() => handleCardClick(index)} className="w-20 h-20 cursor-pointer perspective-1000">
                             <div className={`relative w-full h-full transition-transform duration-500 transform-style-3d ${card.isFlipped || card.isMatched ? 'rotate-y-180' : ''}`}>
                                <div className="absolute w-full h-full backface-hidden flex items-center justify-center bg-brand-gray-DEFAULT rounded-lg">
                                    {/* Face down content */}
                                </div>
                                <div className={`absolute w-full h-full backface-hidden rotate-y-180 flex items-center justify-center rounded-lg ${card.isMatched ? 'bg-green-100 border-2 border-green-400' : 'bg-orange-100'}`}>
                                    <card.Icon className={`w-10 h-10 ${card.isMatched ? 'text-green-600' : 'text-brand-orange-dark'}`} />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
