--Azamina, Queen of the Sinful Spoils
local s,id=GetID()
local PROMPTS=133627399
local AZAMINA=0x1bc
local SINFUL_SPOILS=0x19e
function s.initial_effect(c)
 local summon=Effect.CreateEffect(c)
 summon:SetDescription(aux.Stringid(PROMPTS,0))
 summon:SetCategory(CATEGORY_HANDES|CATEGORY_SPECIAL_SUMMON)
 summon:SetType(EFFECT_TYPE_IGNITION)
 summon:SetRange(LOCATION_HAND|LOCATION_GRAVE)
 summon:SetCountLimit(1,id)
 summon:SetTarget(s.summon_target)
 summon:SetOperation(s.summon_operation)
 c:RegisterEffect(summon)
 local place=Effect.CreateEffect(c)
 place:SetDescription(aux.Stringid(PROMPTS,1))
 place:SetType(EFFECT_TYPE_QUICK_O)
 place:SetCode(EVENT_FREE_CHAIN)
 place:SetRange(LOCATION_MZONE)
 place:SetProperty(EFFECT_FLAG_CARD_TARGET)
 place:SetCountLimit(1,id+1)
 place:SetTarget(s.place_target)
 place:SetOperation(s.place_operation)
 c:RegisterEffect(place)
 local recover=Effect.CreateEffect(c)
 recover:SetDescription(aux.Stringid(PROMPTS,2))
 recover:SetCategory(CATEGORY_SEARCH|CATEGORY_TOHAND)
 recover:SetType(EFFECT_TYPE_SINGLE|EFFECT_TYPE_TRIGGER_O)
 recover:SetCode(EVENT_TO_GRAVE)
 recover:SetProperty(EFFECT_FLAG_DELAY)
 recover:SetCountLimit(1,id+2)
 recover:SetTarget(s.recover_target)
 recover:SetOperation(s.recover_operation)
 c:RegisterEffect(recover)
end
function s.discardable(c)
 return c:IsSetCard(SINFUL_SPOILS) and c:IsDiscardable()
end
function s.can_summon(c,e,tp)
 return Duel.GetLocationCount(tp,LOCATION_MZONE)>0
  and aux.NecroValleyFilter(Card.IsCanBeSpecialSummoned)(c,e,0,tp,false,false)
end
function s.summon_target(e,tp,eg,ep,ev,re,r,rp,chk)
 local c=e:GetHandler()
 if chk==0 then return s.can_summon(c,e,tp)
  and Duel.IsExistingMatchingCard(s.discardable,tp,LOCATION_HAND,0,1,c) end
 Duel.SetOperationInfo(0,CATEGORY_HANDES,nil,0,tp,1)
 Duel.SetOperationInfo(0,CATEGORY_SPECIAL_SUMMON,c,1,tp,c:GetLocation())
end
function s.summon_operation(e,tp)
 local c=e:GetHandler()
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_DISCARD)
 local g=Duel.SelectMatchingCard(tp,s.discardable,tp,LOCATION_HAND,0,1,1,c)
 if #g==0 or Duel.SendtoGrave(g,REASON_EFFECT|REASON_DISCARD)==0 then return end
 Duel.BreakEffect()
 if c:IsRelateToEffect(e) and s.can_summon(c,e,tp) then Duel.SpecialSummon(c,0,tp,tp,false,false,POS_FACEUP) end
end
function s.placeable(c)
 return c:IsLocation(LOCATION_MZONE) and c:IsType(TYPE_MONSTER) and not c:IsType(TYPE_TOKEN)
end
function s.place_target(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
 if chkc then return s.placeable(chkc) end
 if chk==0 then return Duel.GetLocationCount(tp,LOCATION_SZONE)>0
  and Duel.IsExistingTarget(s.placeable,tp,LOCATION_MZONE,LOCATION_MZONE,1,nil) end
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TARGET)
 Duel.SelectTarget(tp,s.placeable,tp,LOCATION_MZONE,LOCATION_MZONE,1,1,nil)
end
function s.place_operation(e,tp)
 local tc=Duel.GetFirstTarget()
 if not tc or not tc:IsRelateToEffect(e) or Duel.GetLocationCount(tp,LOCATION_SZONE)<=0 then return end
 if not Duel.MoveToField(tc,tp,tp,LOCATION_SZONE,POS_FACEUP,true) then return end
 local spell=Effect.CreateEffect(e:GetHandler())
 spell:SetType(EFFECT_TYPE_SINGLE)
 spell:SetCode(EFFECT_CHANGE_TYPE)
 spell:SetValue(TYPE_SPELL|TYPE_CONTINUOUS)
 spell:SetReset(RESET_EVENT|RESETS_STANDARD)
 tc:RegisterEffect(spell)
 local membership=spell:Clone()
 membership:SetCode(EFFECT_ADD_SETCODE)
 membership:SetValue(SINFUL_SPOILS)
 tc:RegisterEffect(membership)
end
function s.searchable(c)
 return c:IsSetCard(AZAMINA) and c:IsType(TYPE_SPELL) and c:IsAbleToHand()
end
function s.recover_target(e,tp,eg,ep,ev,re,r,rp,chk)
 local filter=aux.NecroValleyFilter(s.searchable)
 if chk==0 then return Duel.IsExistingMatchingCard(filter,tp,LOCATION_DECK|LOCATION_GRAVE,0,1,nil) end
 Duel.SetOperationInfo(0,CATEGORY_TOHAND,nil,1,tp,LOCATION_DECK|LOCATION_GRAVE)
end
function s.recover_operation(e,tp)
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_ATOHAND)
 local g=Duel.SelectMatchingCard(tp,aux.NecroValleyFilter(s.searchable),tp,LOCATION_DECK|LOCATION_GRAVE,0,1,1,nil)
 if #g>0 and Duel.SendtoHand(g,nil,REASON_EFFECT)>0 and g:GetFirst():IsLocation(LOCATION_HAND) then Duel.ConfirmCards(1-tp,g) end
end
