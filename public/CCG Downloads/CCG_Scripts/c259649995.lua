--An Axolittle Town
local s,id=GetID()
local PROMPTS=133649995
local THE_AXOLITTLE=259473393
local HAND_REVEAL=EVENT_CUSTOM+259649995
local AXOLITTLE_SPELLS={259275617,259266436,259052562,259577256,259226302,259811549,259649995}
function s.initial_effect(c)
 local activate=Effect.CreateEffect(c)
 activate:SetType(EFFECT_TYPE_ACTIVATE)
 activate:SetCode(EVENT_FREE_CHAIN)
 c:RegisterEffect(activate)
 local search=Effect.CreateEffect(c)
 search:SetDescription(aux.Stringid(PROMPTS,0))
 search:SetCategory(CATEGORY_SEARCH|CATEGORY_TOHAND)
 search:SetType(EFFECT_TYPE_IGNITION)
 search:SetRange(LOCATION_FZONE)
 search:SetCountLimit(1,id)
 search:SetTarget(s.search_target)
 search:SetOperation(s.search_operation)
 c:RegisterEffect(search)
 local negate=Effect.CreateEffect(c)
 negate:SetDescription(aux.Stringid(PROMPTS,1))
 negate:SetCategory(CATEGORY_DISABLE)
 negate:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_TRIGGER_O)
 negate:SetCode(HAND_REVEAL)
 negate:SetRange(LOCATION_FZONE)
 negate:SetProperty(EFFECT_FLAG_CARD_TARGET|EFFECT_FLAG_DELAY)
 negate:SetCountLimit(1,id+1)
 negate:SetCondition(s.reveal_condition)
 negate:SetTarget(s.negate_target)
 negate:SetOperation(s.negate_operation)
 c:RegisterEffect(negate)
end
function s.has_axolittle(tp)
 return Duel.IsExistingMatchingCard(function(c) return c:IsFaceup() and c:IsCode(THE_AXOLITTLE) end,tp,LOCATION_MZONE,0,1,nil)
end
function s.searchable(c,spells)
 return c:IsAbleToHand() and (c:IsCode(THE_AXOLITTLE)
  or (spells and c:IsType(TYPE_SPELL) and c:IsCode(table.unpack(AXOLITTLE_SPELLS))))
end
function s.search_target(e,tp,eg,ep,ev,re,r,rp,chk)
 if chk==0 then return Duel.IsExistingMatchingCard(s.searchable,tp,LOCATION_DECK,0,1,nil,s.has_axolittle(tp)) end
 Duel.SetOperationInfo(0,CATEGORY_TOHAND,nil,1,tp,LOCATION_DECK)
end
function s.search_operation(e,tp)
 if not e:GetHandler():IsRelateToEffect(e) then return end
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_ATOHAND)
 local g=Duel.SelectMatchingCard(tp,s.searchable,tp,LOCATION_DECK,0,1,1,nil,s.has_axolittle(tp))
 if #g>0 and Duel.SendtoHand(g,nil,REASON_EFFECT)>0 and g:GetFirst():IsLocation(LOCATION_HAND) then
  Duel.ConfirmCards(1-tp,g)
 end
end
function s.is_revealed_axolittle(c)
 return c:IsCode(THE_AXOLITTLE) or c:IsCode(table.unpack(AXOLITTLE_SPELLS))
end
function s.reveal_condition(e,tp,eg,ep)
 return ep==tp and eg:IsExists(s.is_revealed_axolittle,1,nil)
end
function s.negate_target(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
 if chkc then return chkc:IsLocation(LOCATION_MZONE) and chkc:IsControler(1-tp) and aux.NegateEffectMonsterFilter(chkc) end
 if chk==0 then return Duel.IsExistingTarget(aux.NegateEffectMonsterFilter,tp,0,LOCATION_MZONE,1,nil) end
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_FACEUP)
 local g=Duel.SelectTarget(tp,aux.NegateEffectMonsterFilter,tp,0,LOCATION_MZONE,1,1,nil)
 Duel.SetOperationInfo(0,CATEGORY_DISABLE,g,1,0,0)
end
function s.negate_operation(e,tp)
 if not e:GetHandler():IsRelateToEffect(e) then return end
 local tc=Duel.GetFirstTarget()
 if not tc or not tc:IsRelateToEffect(e) or not tc:IsFaceup() then return end
 Duel.NegateRelatedChain(tc,RESET_TURN_SET)
 local disable=Effect.CreateEffect(e:GetHandler())
 disable:SetType(EFFECT_TYPE_SINGLE)
 disable:SetCode(EFFECT_DISABLE)
 disable:SetReset(RESET_EVENT|RESETS_STANDARD|RESET_PHASE|PHASE_END)
 tc:RegisterEffect(disable)
 local effects=disable:Clone()
 effects:SetCode(EFFECT_DISABLE_EFFECT)
 effects:SetValue(RESET_TURN_SET)
 tc:RegisterEffect(effects)
end

