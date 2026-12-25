--An Axolittle Adventure
local s,id=GetID()
local PROMPTS=133275617
local THE_AXOLITTLE=259473393
local HAND_REVEAL=EVENT_CUSTOM+259649995
local AXOLITTLE={259275617,259266436,259052562,259577256,259226302,259811549,259649995,THE_AXOLITTLE}
local SHOW_LOCATIONS=LOCATION_HAND|LOCATION_DECK|LOCATION_GRAVE|LOCATION_REMOVED
function s.initial_effect(c)
 local activate=Effect.CreateEffect(c)
 activate:SetDescription(aux.Stringid(PROMPTS,0))
 activate:SetCategory(CATEGORY_DISABLE|CATEGORY_TOHAND)
 activate:SetType(EFFECT_TYPE_ACTIVATE)
 activate:SetCode(EVENT_FREE_CHAIN)
 activate:SetProperty(EFFECT_FLAG_CARD_TARGET)
 activate:SetCountLimit(1,id)
 activate:SetCost(s.reveal_cost)
 activate:SetTarget(s.negate_target)
 activate:SetOperation(s.negate_operation)
 c:RegisterEffect(activate)
 local recover=Effect.CreateEffect(c)
 recover:SetDescription(aux.Stringid(PROMPTS,3))
 recover:SetCategory(CATEGORY_TOHAND)
 recover:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_TRIGGER_O)
 recover:SetCode(HAND_REVEAL)
 recover:SetRange(LOCATION_GRAVE)
 recover:SetProperty(EFFECT_FLAG_DELAY)
 recover:SetCountLimit(1,id+1)
 recover:SetCondition(function(e,tp,eg,ep) return ep==tp and #eg>0 end)
 recover:SetTarget(s.recover_target)
 recover:SetOperation(s.recover_operation)
 c:RegisterEffect(recover)
end
function s.axolittle(c)
 return c:IsCode(table.unpack(AXOLITTLE))
end
function s.showable(c)
 return c:IsType(TYPE_SPELL) and s.axolittle(c)
  and (not c:IsLocation(LOCATION_REMOVED) or c:IsFaceup())
end
function s.revealable(c)
 return s.showable(c) and not c:IsPublic()
end
function s.reveal_cost(e,tp,eg,ep,ev,re,r,rp,chk)
 local c=e:GetHandler()
 local hand=Duel.GetMatchingGroup(s.revealable,tp,LOCATION_HAND,0,c)
 local pool=Duel.GetMatchingGroup(s.showable,tp,SHOW_LOCATIONS,0,c)
 local alternate=Duel.IsExistingMatchingCard(function(c) return c:IsFaceup() and c:IsCode(THE_AXOLITTLE) end,tp,LOCATION_MZONE,0,1,nil)
  and pool:GetClassCount(Card.GetCode)>=3
 if chk==0 then return #hand>0 or alternate end
 local show_three=alternate and (#hand==0 or Duel.SelectOption(tp,aux.Stringid(PROMPTS,1),aux.Stringid(PROMPTS,2))==1)
 local shown
 if not show_three then
  Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_CONFIRM)
  shown=hand:Select(tp,1,1,nil)
 else
  shown=Group.CreateGroup()
  for i=1,3 do
   Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_CONFIRM)
   local chosen=pool:Select(tp,1,1,nil):GetFirst()
   shown:AddCard(chosen)
   pool=pool:Filter(function(card) return not card:IsCode(chosen:GetCode()) end,nil)
  end
 end
 Duel.ConfirmCards(1-tp,shown)
 local revealed_hand=shown:Filter(function(card) return card:IsLocation(LOCATION_HAND) and not card:IsPublic() end,nil)
 if #revealed_hand>0 then Duel.RaiseEvent(revealed_hand,HAND_REVEAL,e,REASON_COST,tp,tp,0) end
 if shown:IsExists(Card.IsLocation,1,nil,LOCATION_HAND) then Duel.ShuffleHand(tp) end
 if shown:IsExists(Card.IsLocation,1,nil,LOCATION_DECK) then Duel.ShuffleDeck(tp) end
end
function s.negate_target(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
 if chkc then return chkc:IsOnField() and chkc:IsControler(1-tp) end
 if chk==0 then
  return Duel.IsExistingTarget(Card.IsOnField,tp,0,LOCATION_ONFIELD,1,nil)
   and Duel.IsExistingMatchingCard(s.can_negate,tp,0,LOCATION_ONFIELD,1,nil,e)
 end
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TARGET)
 Duel.SelectTarget(tp,Card.IsOnField,tp,0,LOCATION_ONFIELD,1,1,nil)
end
function s.can_negate(c,e)
 return c:IsFaceup() and c:IsCanBeDisabledByEffect(e)
end
function s.returnable(c)
 return c:IsAbleToHand() and ((c:IsLocation(LOCATION_GRAVE) and s.axolittle(c))
  or (c:IsOnField() and c:IsFacedown()))
end
function s.negate_operation(e,tp)
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_FACEUP)
 local tc=Duel.SelectMatchingCard(tp,s.can_negate,tp,0,LOCATION_ONFIELD,1,1,nil,e):GetFirst()
 if not tc or tc:IsImmuneToEffect(e) then return end
 Duel.NegateRelatedChain(tc,RESET_TURN_SET)
 local disable=Effect.CreateEffect(e:GetHandler())
 disable:SetType(EFFECT_TYPE_SINGLE)
 disable:SetCode(EFFECT_DISABLE)
 disable:SetReset(RESET_EVENT|RESETS_STANDARD)
 tc:RegisterEffect(disable)
 local effects=disable:Clone()
 effects:SetCode(EFFECT_DISABLE_EFFECT)
 effects:SetValue(RESET_TURN_SET)
 tc:RegisterEffect(effects)
 Duel.AdjustInstantly(tc)
 if not tc:IsDisabled() then return end
 local filter=aux.NecroValleyFilter(s.returnable)
 local loc=LOCATION_ONFIELD|LOCATION_GRAVE
 if not Duel.IsExistingMatchingCard(filter,tp,loc,0,1,nil)
  or not Duel.SelectYesNo(tp,aux.Stringid(PROMPTS,4)) then return end
 Duel.BreakEffect()
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_RTOHAND)
 local g=Duel.SelectMatchingCard(tp,filter,tp,loc,0,1,1,nil)
 if #g>0 then Duel.SendtoHand(g,nil,REASON_EFFECT) end
end
function s.recover_target(e,tp,eg,ep,ev,re,r,rp,chk)
 local c=e:GetHandler()
 if chk==0 then return c:IsAbleToHand() end
 Duel.SetOperationInfo(0,CATEGORY_TOHAND,c,1,0,0)
end
function s.recover_operation(e,tp)
 local c=e:GetHandler()
 if c:IsRelateToEffect(e) and aux.NecroValleyFilter(Card.IsAbleToHand)(c) then
  Duel.SendtoHand(c,nil,REASON_EFFECT)
 end
end




