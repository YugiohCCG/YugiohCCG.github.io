--An Axolittle Rest
local s,id=GetID()
local HAND_REVEAL=EVENT_CUSTOM+259649995
local PROMPTS=133226302
local AXOLITTLE={259275617,259266436,259052562,259577256,259226302,259811549,259649995,259473393}
local SET_LOCATIONS=LOCATION_DECK|LOCATION_GRAVE|LOCATION_REMOVED
function s.initial_effect(c)
 local activate=Effect.CreateEffect(c)
 activate:SetDescription(aux.Stringid(PROMPTS,0))
 activate:SetType(EFFECT_TYPE_ACTIVATE)
 activate:SetCode(EVENT_FREE_CHAIN)
 activate:SetCountLimit(1,id)
 activate:SetCost(s.reveal_cost)
 activate:SetTarget(s.mode_target)
 activate:SetOperation(s.mode_operation)
 c:RegisterEffect(activate)
end
function s.hidden(c)
 return not c:IsPublic()
end
function s.reveal_cost(e,tp,eg,ep,ev,re,r,rp,chk)
 if chk==0 then return true end
 local c=e:GetHandler()
 if not Duel.IsExistingMatchingCard(s.hidden,tp,LOCATION_HAND,0,1,c)
  or not Duel.SelectYesNo(tp,aux.Stringid(PROMPTS,1)) then return end
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_CONFIRM)
 local g=Duel.SelectMatchingCard(tp,s.hidden,tp,LOCATION_HAND,0,1,1,c)
 if #g==0 then return end
 Duel.ConfirmCards(1-tp,g)
 Duel.RaiseEvent(g,HAND_REVEAL,e,REASON_EFFECT,tp,tp,0)
 Duel.ShuffleHand(tp)
end
function s.sendable(c)
 return c:IsCode(table.unpack(AXOLITTLE)) and c:IsAbleToGrave()
end
function s.settable(c)
 return c:IsType(TYPE_SPELL) and c:IsCode(table.unpack(AXOLITTLE))
  and (not c:IsLocation(LOCATION_REMOVED) or c:IsFaceup()) and c:IsSSetable()
end
function s.mode_target(e,tp,eg,ep,ev,re,r,rp,chk)
 local send=Duel.IsPlayerCanDraw(tp,1) and Duel.IsExistingMatchingCard(s.sendable,tp,LOCATION_DECK,0,1,nil)
 local set=Duel.IsExistingMatchingCard(aux.NecroValleyFilter(s.settable),tp,SET_LOCATIONS,0,1,nil)
 if chk==0 then return send or set end
 local mode
 if send and set then mode=Duel.SelectOption(tp,aux.Stringid(PROMPTS,2),aux.Stringid(PROMPTS,3))
 else mode=send and 0 or 1 end
 e:SetLabel(mode)
 if mode==0 then
  Duel.SetOperationInfo(0,CATEGORY_TOGRAVE,nil,1,tp,LOCATION_DECK)
  Duel.SetOperationInfo(0,CATEGORY_DRAW,nil,0,tp,1)
 end
end
function s.mode_operation(e,tp)
 if e:GetLabel()==0 then
  Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TOGRAVE)
  local card=Duel.SelectMatchingCard(tp,s.sendable,tp,LOCATION_DECK,0,1,1,nil):GetFirst()
  if not card or Duel.SendtoGrave(card,REASON_EFFECT)==0 or not card:IsLocation(LOCATION_GRAVE) then return end
  Duel.BreakEffect()
  Duel.Draw(tp,1,REASON_EFFECT)
  return
 end
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SET)
 local spell=Duel.SelectMatchingCard(tp,aux.NecroValleyFilter(s.settable),tp,SET_LOCATIONS,0,1,1,nil):GetFirst()
 if not spell or Duel.SSet(tp,spell)==0 then return end
 local c=e:GetHandler()
 if not c:IsRelateToEffect(e) or not c:IsCanTurnSet() then return end
 Duel.BreakEffect()
 c:CancelToGrave()
 if Duel.ChangePosition(c,POS_FACEDOWN)==0 then return end
 local lock=Effect.CreateEffect(c)
 lock:SetType(EFFECT_TYPE_SINGLE)
 lock:SetCode(EFFECT_CANNOT_TRIGGER)
 lock:SetProperty(EFFECT_FLAG_CLIENT_HINT)
 lock:SetDescription(aux.Stringid(PROMPTS,4))
 lock:SetReset(RESET_EVENT|RESETS_STANDARD|RESET_PHASE|PHASE_END)
 c:RegisterEffect(lock)
 Duel.RaiseEvent(c,EVENT_SSET,e,REASON_EFFECT,tp,tp,0)
end
