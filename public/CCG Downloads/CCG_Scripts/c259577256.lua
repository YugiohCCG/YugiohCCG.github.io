--An Axolittle Pond
local s,id=GetID()
local HAND_REVEAL=EVENT_CUSTOM+259649995
local PROMPTS=133577256
local AXOLITTLE={259275617,259266436,259052562,259577256,259226302,259811549,259649995}
function s.initial_effect(c)
 local activate=Effect.CreateEffect(c)
 activate:SetType(EFFECT_TYPE_ACTIVATE)
 activate:SetCode(EVENT_FREE_CHAIN)
 c:RegisterEffect(activate)
 local recover=Effect.CreateEffect(c)
 recover:SetDescription(aux.Stringid(PROMPTS,0))
 recover:SetCategory(CATEGORY_TOHAND|CATEGORY_RECOVER)
 recover:SetType(EFFECT_TYPE_IGNITION)
 recover:SetRange(LOCATION_SZONE)
 recover:SetProperty(EFFECT_FLAG_CARD_TARGET)
 recover:SetCountLimit(1,id)
 recover:SetTarget(s.return_target)
 recover:SetOperation(s.return_operation)
 c:RegisterEffect(recover)
 local collect=Effect.CreateEffect(c)
 collect:SetDescription(aux.Stringid(PROMPTS,2))
 collect:SetCategory(CATEGORY_TOHAND|CATEGORY_TODECK)
 collect:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_TRIGGER_O)
 collect:SetRange(LOCATION_SZONE)
 collect:SetProperty(EFFECT_FLAG_CARD_TARGET|EFFECT_FLAG_DELAY)
 collect:SetCode(EVENT_SSET)
 collect:SetCountLimit(1,id+1)
 collect:SetCondition(s.collect_condition)
 collect:SetTarget(s.collect_target)
 collect:SetOperation(s.collect_operation)
 c:RegisterEffect(collect)
 local monsters=collect:Clone()
 monsters:SetCode(EVENT_MSET)
 c:RegisterEffect(monsters)
end
function s.return_target(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
 if chkc then return chkc:IsControler(tp) and chkc:IsOnField() and chkc:IsAbleToHand() end
 if chk==0 then return Duel.IsExistingTarget(Card.IsAbleToHand,tp,LOCATION_ONFIELD,0,1,nil) end
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_RTOHAND)
 local g=Duel.SelectTarget(tp,Card.IsAbleToHand,tp,LOCATION_ONFIELD,0,1,1,nil)
 Duel.SetOperationInfo(0,CATEGORY_TOHAND,g,1,0,0)
end
function s.revealable(c)
 return c:IsCode(table.unpack(AXOLITTLE)) and c:IsType(TYPE_SPELL) and not c:IsPublic()
end
function s.return_operation(e,tp)
 if not e:GetHandler():IsRelateToEffect(e) then return end
 local tc=Duel.GetFirstTarget()
 if not tc or not tc:IsRelateToEffect(e) or Duel.SendtoHand(tc,nil,REASON_EFFECT)==0 then return end
 if not tc:IsLocation(LOCATION_HAND|LOCATION_EXTRA) then return end
 if not Duel.IsExistingMatchingCard(s.revealable,tp,LOCATION_HAND,0,1,nil)
  or not Duel.SelectYesNo(tp,aux.Stringid(PROMPTS,1)) then return end
 Duel.BreakEffect()
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_CONFIRM)
 local g=Duel.SelectMatchingCard(tp,s.revealable,tp,LOCATION_HAND,0,1,1,nil)
 if #g==0 then return end
 Duel.ConfirmCards(1-tp,g)
 Duel.RaiseEvent(g,HAND_REVEAL,e,REASON_EFFECT,tp,tp,0)
 Duel.ShuffleHand(tp)
 Duel.Recover(tp,1000,REASON_EFFECT)
end
function s.collect_condition(e,tp,eg,ep,ev,re,r,rp)
 return re~=nil and (r==0 or (r&REASON_EFFECT)~=0)
end
function s.collectable(c,e,tp)
 return c:IsOnField() and c:IsFacedown() and c:IsCanBeEffectTarget(e)
  and ((c:GetOwner()==tp and c:IsAbleToHand()) or (c:GetOwner()~=tp and c:IsAbleToDeck()))
end
function s.collect_target(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
 if chkc then return eg:IsContains(chkc) and s.collectable(chkc,e,tp) end
 local pool=eg:Filter(s.collectable,nil,e,tp)
 if chk==0 then return #pool>0 end
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TARGET)
 Duel.SetTargetCard(pool:Select(tp,1,#pool,nil))
end
function s.collect_operation(e,tp)
 if not e:GetHandler():IsRelateToEffect(e) then return end
 local g=Duel.GetChainInfo(0,CHAININFO_TARGET_CARDS)
 if not g then return end
 g=g:Filter(function(c) return c:IsRelateToEffect(e) and c:IsOnField() end,nil)
 local hand=g:Filter(function(c) return c:GetOwner()==tp end,nil)
 local deck=g-hand
 if #hand>0 then Duel.SendtoHand(hand,nil,REASON_EFFECT) end
 if #deck>0 then Duel.SendtoDeck(deck,nil,SEQ_DECKSHUFFLE,REASON_EFFECT) end
end


