--Ancient Gear Assault
local s,id=GetID()
local PROMPTS=133441063
local ANCIENT_GEAR=0x7
local ULTIMATE_GOLEM=12652643
local CHAOS_GIANT=51788412
function s.initial_effect(c)
 local activate=Effect.CreateEffect(c)
 activate:SetDescription(aux.Stringid(PROMPTS,0))
 activate:SetCategory(CATEGORY_DESTROY|CATEGORY_DAMAGE)
 activate:SetType(EFFECT_TYPE_ACTIVATE)
 activate:SetCode(EVENT_FREE_CHAIN)
 activate:SetCountLimit(1,id)
 activate:SetCondition(s.condition)
 activate:SetTarget(s.destroy_target)
 activate:SetOperation(s.destroy_operation)
 c:RegisterEffect(activate)
 local recover=Effect.CreateEffect(c)
 recover:SetDescription(aux.Stringid(PROMPTS,2))
 recover:SetCategory(CATEGORY_TOHAND)
 recover:SetType(EFFECT_TYPE_IGNITION)
 recover:SetRange(LOCATION_GRAVE)
 recover:SetProperty(EFFECT_FLAG_CARD_TARGET)
 recover:SetCountLimit(1,id)
 recover:SetCost(aux.bfgcost)
 recover:SetTarget(s.recover_target)
 recover:SetOperation(s.recover_operation)
 c:RegisterEffect(recover)
end
function s.gear_monster(c)
 return c:IsFaceup() and c:IsType(TYPE_MONSTER) and c:IsSetCard(ANCIENT_GEAR)
end
function s.boss(c,...)
 return c:IsFaceup() and c:IsCode(...)
end
function s.condition(e,tp)
 return Duel.IsExistingMatchingCard(s.gear_monster,tp,LOCATION_MZONE,0,1,nil)
end
function s.spell_trap(c)
 return c:IsType(TYPE_SPELL|TYPE_TRAP)
end
function s.destroy_target(e,tp,eg,ep,ev,re,r,rp,chk)
 local group=Duel.GetMatchingGroup(s.spell_trap,tp,0,LOCATION_ONFIELD,nil)
 if chk==0 then return #group>0 end
 Duel.SetOperationInfo(0,CATEGORY_DESTROY,group,1,0,0)
end
function s.destroy_operation(e,tp)
 local group=Duel.GetMatchingGroup(s.spell_trap,tp,0,LOCATION_ONFIELD,nil)
 if #group==0 then return end
 local maximum=Duel.GetMatchingGroupCount(s.gear_monster,tp,LOCATION_MZONE,0,nil)+1
 if not Duel.IsExistingMatchingCard(s.boss,tp,LOCATION_MZONE,0,1,nil,ULTIMATE_GOLEM,CHAOS_GIANT)
  or not Duel.SelectYesNo(tp,aux.Stringid(PROMPTS,1)) then
  Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_DESTROY)
  group=group:Select(tp,1,math.min(maximum,#group),nil)
 end
 if Duel.Destroy(group,REASON_EFFECT)==0 then return end
 local destroyed=Duel.GetOperatedGroup():Filter(function(c) return group:IsContains(c) and c:IsReason(REASON_DESTROY) end,nil)
 if #destroyed==0 or not Duel.IsExistingMatchingCard(s.boss,tp,LOCATION_MZONE,0,1,nil,CHAOS_GIANT) then return end
 Duel.BreakEffect()
 Duel.Damage(1-tp,#destroyed*500,REASON_EFFECT)
end
function s.recoverable(c)
 return not c:IsCode(id) and c:IsSetCard(ANCIENT_GEAR) and s.spell_trap(c) and c:IsAbleToHand()
end
function s.recover_target(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
 local filter=aux.NecroValleyFilter(s.recoverable)
 if chkc then return chkc:IsLocation(LOCATION_GRAVE) and chkc:IsControler(tp) and filter(chkc) end
 if chk==0 then return Duel.IsExistingTarget(filter,tp,LOCATION_GRAVE,0,1,nil) end
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_ATOHAND)
 local group=Duel.SelectTarget(tp,filter,tp,LOCATION_GRAVE,0,1,1,nil)
 Duel.SetOperationInfo(0,CATEGORY_TOHAND,group,1,0,0)
end
function s.recover_operation(e,tp)
 local tc=Duel.GetFirstTarget()
 if tc and tc:IsRelateToEffect(e) and aux.NecroValleyFilter(s.recoverable)(tc)
  and Duel.SendtoHand(tc,nil,REASON_EFFECT)>0 and tc:IsLocation(LOCATION_HAND) then
  Duel.ConfirmCards(1-tp,tc)
 end
end
