import React from 'react';
import { Check, Sparkles, X, ShoppingBag } from 'lucide-react';
import { PETS_CATALOG, PetId } from '../data/petsAndMastery';
import { MarigoldCoinIcon, PetIcon } from './Icons';

interface PetsShopModalProps {
  coins: number;
  ownedPets: Set<PetId>;
  equippedPet: PetId | null;
  onBuyPet: (petId: PetId) => void;
  onEquipPet: (petId: PetId | null) => void;
  onClose: () => void;
}

export const PetsShopModal: React.FC<PetsShopModalProps> = ({
  coins,
  ownedPets,
  equippedPet,
  onBuyPet,
  onEquipPet,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-40 bg-[#090612]/88 flex items-center justify-center p-2 sm:p-6">
      <div className="coco-panel coco-ornate rounded-none w-full max-w-4xl max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 px-3.5 py-3 sm:px-5 sm:py-4 border-b-2 border-[#090612] bg-[#100920]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-400 border-2 border-[#090612] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5 text-[#090612]" />
            </div>
            <div>
              <h2 className="font-crest text-lg sm:text-xl font-bold text-[#FAF5EE]">
                Spirit Companions Sanctuary
              </h2>
              <p className="text-xs text-[#FAF5EE]/70">
                Bind an alebrije or spirit guardian in marigold flame to walk beside Don Cempa
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-[#1D1238] border-2 border-[#090612]">
              <MarigoldCoinIcon className="w-4 h-4" />
              <span className="font-mono-num text-xs font-bold text-amber-200">
                {coins} Coins
              </span>
            </div>
            <button
              onClick={onClose}
              title="Close"
              className="coco-btn p-2 rounded-none text-[#FAF5EE]/85 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Lore Strip */}
        <div className="px-3.5 sm:px-5 py-2 bg-[#100920] border-b-2 border-[#090612] text-[11px] text-[#FAF5EE]/75 flex flex-wrap items-center justify-between gap-2">
          <span>
            Altar Spirit Companions · Guardians awakened by golden marigold offerings
          </span>
          <span className="font-mono-num text-amber-200 font-semibold">
            Bound: {ownedPets.size} / {PETS_CATALOG.length}
          </span>
        </div>

        {/* Pets Grid */}
        <div className="p-3.5 sm:p-5 overflow-y-auto studio-scroll grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {PETS_CATALOG.map((pet) => {
            const owned = ownedPets.has(pet.id);
            const equipped = equippedPet === pet.id;
            const canAfford = coins >= pet.price;

            return (
              <div
                key={pet.id}
                style={{
                  borderColor: equipped ? pet.accentColor : '#090612',
                }}
                className={`relative flex flex-col justify-between rounded-none border-[3px] p-4 shadow-[4px_4px_0_#090612] transition-colors ${
                  equipped ? 'bg-[#2B2144]' : 'bg-[#1D1238] hover:bg-[#241744]'
                }`}
              >
                {equipped && (
                  <span
                    className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono-num font-bold uppercase tracking-wider text-[#090612] border border-[#090612]"
                    style={{ backgroundColor: pet.accentColor }}
                  >
                    <Check className="w-3 h-3" />
                    Equipped
                  </span>
                )}

                <div>
                  <div className="flex items-center gap-3 mb-3">
                    <div
                      className="w-12 h-12 border-2 border-[#090612] flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `${pet.accentColor}28`,
                      }}
                    >
                      <PetIcon petId={pet.id} animated className="w-9 h-9" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-crest text-sm font-bold text-[#FAF5EE] truncate">
                        {pet.name}
                      </h3>
                      <div className="text-[11px] font-semibold" style={{ color: pet.accentColor }}>
                        {pet.species}
                      </div>
                      <div className="inline-flex items-center gap-1 text-[10px] text-amber-200/85 mt-0.5">
                        <Sparkles className="w-3 h-3" />
                        <span>{pet.perk}</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-[#FAF5EE]/75 leading-relaxed mb-4">
                    {pet.description}
                  </p>
                </div>

                <div className="pt-3 border-t-2 border-[#090612] flex items-center justify-between gap-2">
                  {owned ? (
                    <button
                      onClick={() => onEquipPet(equipped ? null : pet.id)}
                      className={`w-full py-2 px-3 rounded-none text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        equipped ? 'coco-btn text-rose-200' : 'coco-cta'
                      }`}
                    >
                      {equipped ? 'Dismiss Companion' : 'Summon Companion'}
                    </button>
                  ) : (
                    <>
                      <div className="flex items-center gap-1.5">
                        <MarigoldCoinIcon className="w-4 h-4" />
                        <span className="font-mono-num text-sm font-bold text-amber-200">
                          {pet.price}
                        </span>
                      </div>
                      <button
                        onClick={() => onBuyPet(pet.id)}
                        disabled={!canAfford}
                        className={`px-4 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 ${
                          canAfford
                            ? 'coco-cta cursor-pointer'
                            : 'coco-btn opacity-45 cursor-not-allowed'
                        }`}
                      >
                        {canAfford ? 'Bind Spirit' : 'Need Coins'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
