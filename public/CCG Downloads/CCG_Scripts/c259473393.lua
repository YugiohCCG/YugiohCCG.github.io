--The Axolittle
local s,id=GetID()
local HAND_REVEAL=EVENT_CUSTOM+259649995
local PROMPTS=133473393
local AXOLITTLE={259275617,259266436,259052562,259577256,259226302,259811549,259649995}
function s.initial_effect(c)
 local hand=Effect.CreateEffect(c)
 hand:SetDescription(aux.Stringid(PROMPTS,0))
 hand:SetCategory(CATEGORY_SPECIAL_SUMMON)
 hand:SetType(EFFECT_TYPE_IGNITION)
 hand:SetRange(LOCATION_HAND)
 hand:SetCountLimit(1,id)
 hand:SetCost(s.reveal)
 hand:SetTarget(s.set_target)
 hand:SetOperation(s.set_operation)
 c:RegisterEffect(hand)
 local bounce=Effect.CreateEffect(c)
 bounce:SetDescription(aux.Stringid(PROMPTS,1))
 bounce:SetCategory(CATEGORY_TOHAND)
 bounce:SetType(EFFECT_TYPE_SINGLE|EFFECT_TYPE_TRIGGER_O)
 bounce:SetProperty(EFFECT_FLAG_DELAY)
 bounce:SetCode(EVENT_SUMMON_SUCCESS)
 bounce:SetCountLimit(1,id+1)
 bounce:SetTarget(s.bounce_target)
 bounce:SetOperation(s.bounce_operation)
 c:RegisterEffect(bounce)
 local special=bounce:Clone()
 special:SetCode(EVENT_SPSUMMON_SUCCESS)
 c:RegisterEffect(special)
 local recover=Effect.CreateEffect(c)
 recover:SetDescription(aux.Stringid(PROMPTS,2))
 recover:SetCategory(CATEGORY_REMOVE|CATEGORY_TOHAND)
 recover:SetType(EFFECT_TYPE_QUICK_O)
 recover:SetCode(EVENT_CHAINING)
 recover:SetRange(LOCATION_GRAVE)
 recover:SetProperty(EFFECT_FLAG_CARD_TARGET)
 recover:SetCountLimit(1,id+2)
 recover:SetCondition(s.recover_condition)
 recover:SetTarget(s.recover_target)
 recover:SetOperation(s.recover_operation)
 c:RegisterEffect(recover)
end
function s.reveal(e,tp,eg,ep,ev,re,r,rp,chk)
 local c=e:GetHandler()
 if chk==0 then return not c:IsPublic() end
 Duel.ConfirmCards(1-tp,c)
 Duel.RaiseEvent(c,HAND_REVEAL,e,REASON_EFFECT,tp,tp,0)
 Duel.ShuffleHand(tp)
end
function s.settable(c)
 return c:IsCode(table.unpack(AXOLITTLE)) and c:IsType(TYPE_SPELL) and c:IsSSetable()
end
function s.set_target(e,tp,eg,ep,ev,re,r,rp,chk)
 local c=e:GetHandler()
 if chk==0 then
  return Duel.GetLocationCount(tp,LOCATION_MZONE)>0 and c:IsCanBeSpecialSummoned(e,0,tp,false,false)
   and Duel.IsExistingMatchingCard(s.settable,tp,LOCATION_DECK,0,1,nil)
 end
 Duel.SetOperationInfo(0,CATEGORY_SPECIAL_SUMMON,c,1,tp,LOCATION_HAND)
end
function s.set_operation(e,tp)
 local c=e:GetHandler()
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SET)
 local spell=Duel.SelectMatchingCard(tp,s.settable,tp,LOCATION_DECK,0,1,1,nil):GetFirst()
 if not spell or Duel.SSet(tp,spell)==0 then return end
 if c:IsRelateToEffect(e) and c:IsLocation(LOCATION_HAND) then
  Duel.SpecialSummon(c,0,tp,tp,false,false,POS_FACEUP)
 end
end
function s.bounceable(c)
 return c:IsType(TYPE_SPELL|TYPE_TRAP) and c:IsAbleToHand()
end
function s.bounce_target(e,tp,eg,ep,ev,re,r,rp,chk)
 if chk==0 then return Duel.IsExistingMatchingCard(s.bounceable,tp,LOCATION_ONFIELD,LOCATION_ONFIELD,1,nil) end
 Duel.SetOperationInfo(0,CATEGORY_TOHAND,nil,1,PLAYER_ALL,LOCATION_ONFIELD)
end
function s.bounce_operation(e,tp)
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_RTOHAND)
 local group=Duel.SelectMatchingCard(tp,s.bounceable,tp,LOCATION_ONFIELD,LOCATION_ONFIELD,1,1,nil)
 if #group>0 then Duel.SendtoHand(group,nil,REASON_EFFECT) end
end
function s.recover_condition(e,tp,eg,ep,ev,re,r,rp)
 return rp==tp and re:IsActiveType(TYPE_SPELL)
end
function s.spell_to_banish(c)
 return c:IsType(TYPE_SPELL) and c:IsAbleToRemove()
end
function s.recover_target(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
 local c=e:GetHandler()
 if chkc then return chkc:IsLocation(LOCATION_GRAVE) and chkc:IsControler(tp) and s.spell_to_banish(chkc) end
 if chk==0 then return c:IsAbleToHand() and Duel.IsExistingTarget(s.spell_to_banish,tp,LOCATION_GRAVE,0,1,nil) end
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_REMOVE)
 local group=Duel.SelectTarget(tp,s.spell_to_banish,tp,LOCATION_GRAVE,0,1,1,nil)
 Duel.SetOperationInfo(0,CATEGORY_REMOVE,group,1,0,0)
 Duel.SetOperationInfo(0,CATEGORY_TOHAND,c,1,0,0)
end
function s.recover_operation(e,tp)
 local tc=Duel.GetFirstTarget()
 if not tc or not tc:IsRelateToEffect(e) then return end
 if Duel.Remove(tc,POS_FACEUP,REASON_EFFECT)==0 or not tc:IsLocation(LOCATION_REMOVED) then return end
 local c=e:GetHandler()
 if c:IsRelateToEffect(e) then Duel.SendtoHand(c,nil,REASON_EFFECT) end
end
