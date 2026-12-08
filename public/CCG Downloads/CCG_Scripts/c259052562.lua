--An Axolittle Painting
local s,id=GetID()
local HAND_REVEAL=EVENT_CUSTOM+259649995
local PROMPTS=133052562
local AXOLITTLE={259275617,259266436,259052562,259577256,259226302,259811549,259649995,259473393}
function s.initial_effect(c)
 local activate=Effect.CreateEffect(c)
 activate:SetDescription(aux.Stringid(PROMPTS,0))
 activate:SetCategory(CATEGORY_TOHAND|CATEGORY_CONTROL)
 activate:SetType(EFFECT_TYPE_ACTIVATE)
 activate:SetCode(EVENT_FREE_CHAIN)
 activate:SetProperty(EFFECT_FLAG_CARD_TARGET)
 activate:SetCountLimit(1,id)
 activate:SetTarget(s.return_target)
 activate:SetOperation(s.return_operation)
 c:RegisterEffect(activate)
 local recover=Effect.CreateEffect(c)
 recover:SetDescription(aux.Stringid(PROMPTS,2))
 recover:SetType(EFFECT_TYPE_SINGLE|EFFECT_TYPE_TRIGGER_O)
 recover:SetCode(EVENT_TO_GRAVE)
 recover:SetProperty(EFFECT_FLAG_DELAY)
 recover:SetCountLimit(1,id+1)
 recover:SetCondition(s.set_condition)
 recover:SetTarget(s.set_target)
 recover:SetOperation(s.set_operation)
 c:RegisterEffect(recover)
end
function s.axolittle(c)
 return c:IsCode(table.unpack(AXOLITTLE))
end
function s.can_return(c)
 return (c:IsFacedown() or s.axolittle(c)) and c:IsAbleToHand()
end
function s.return_target(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
 local c=e:GetHandler()
 if chkc then return chkc~=c and chkc:IsControler(tp) and chkc:IsOnField() and s.can_return(chkc) end
 if chk==0 then return Duel.IsExistingTarget(s.can_return,tp,LOCATION_ONFIELD,0,1,c) end
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_RTOHAND)
 local g=Duel.SelectTarget(tp,s.can_return,tp,LOCATION_ONFIELD,0,1,1,c)
 Duel.SetOperationInfo(0,CATEGORY_TOHAND,g,1,0,0)
end
function s.revealable(c)
 return s.axolittle(c) and not c:IsPublic()
end
function s.can_take(c)
 return c:IsControlerCanBeChanged()
end
function s.return_operation(e,tp)
 local tc=Duel.GetFirstTarget()
 if not tc or not tc:IsRelateToEffect(e) or Duel.SendtoHand(tc,nil,REASON_EFFECT)==0 then return end
 if not tc:IsLocation(LOCATION_HAND|LOCATION_EXTRA) then return end
 if Duel.GetLocationCount(tp,LOCATION_MZONE)<=0
  or not Duel.IsExistingMatchingCard(s.revealable,tp,LOCATION_HAND,0,2,nil)
  or not Duel.IsExistingMatchingCard(s.can_take,tp,0,LOCATION_MZONE,1,nil)
  or not Duel.SelectYesNo(tp,aux.Stringid(PROMPTS,1)) then return end
 Duel.BreakEffect()
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_CONFIRM)
 local hand=Duel.SelectMatchingCard(tp,s.revealable,tp,LOCATION_HAND,0,2,2,nil)
 if #hand~=2 then return end
 Duel.ConfirmCards(1-tp,hand)
 Duel.RaiseEvent(hand,HAND_REVEAL,e,REASON_EFFECT,tp,tp,0)
 Duel.ShuffleHand(tp)
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_CONTROL)
 local target=Duel.SelectMatchingCard(tp,s.can_take,tp,0,LOCATION_MZONE,1,1,nil):GetFirst()
 if target then Duel.GetControl(target,tp) end
end
function s.set_condition(e)
 return not e:GetHandler():IsPreviousLocation(LOCATION_ONFIELD)
end
function s.set_target(e,tp,eg,ep,ev,re,r,rp,chk)
 if chk==0 then
  return e:GetHandler():IsSSetable() and Duel.IsExistingMatchingCard(s.revealable,tp,LOCATION_HAND,0,1,nil)
 end
end
function s.set_operation(e,tp)
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_CONFIRM)
 local hand=Duel.SelectMatchingCard(tp,s.revealable,tp,LOCATION_HAND,0,1,1,nil)
 if #hand~=1 then return end
 Duel.ConfirmCards(1-tp,hand)
 Duel.RaiseEvent(hand,HAND_REVEAL,e,REASON_EFFECT,tp,tp,0)
 Duel.ShuffleHand(tp)
 Duel.BreakEffect()
 local c=e:GetHandler()
 if c:IsRelateToEffect(e) and aux.NecroValleyFilter(Card.IsSSetable)(c) then Duel.SSet(tp,c) end
end
